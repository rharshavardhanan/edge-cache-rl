#!/usr/bin/env python3
"""
Hypothesis test for AS-RL underperformance.

H1: the Q-values are dominated by the last handful of requests, because
    update_on_request() applies a Q-update on EVERY request using that single
    request's 0/1 outcome as the reward, with lr=0.2. Between two decisions
    (200 requests) that is an exponential moving average with a time constant
    of about 1/lr = 5 requests. So at the moment an action is chosen, Q[s][a]
    encodes "did the last ~5 requests hit", not "how did this action do over
    its 200-request tenure".

Prediction if H1 holds:
  - the action chosen at decision points is close to uniform over the three
    actions, i.e. the learner is not actually selecting anything
  - Q-values sit spread across [0,1] rather than concentrating near the true
    per-action hit rate

Run:  python3 research/experiments/asrl_probe.py
"""

import json
import os
import sys
from collections import Counter

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from cache_simulator import CacheSimulator  # noqa: E402
from mixed_pattern_generator import MixedPatternGenerator  # noqa: E402
from policies.asRL import ActionSpaceRL  # noqa: E402

NUM_CONTENTS = 10000
TOTAL_REQUESTS = 150000
CAPACITY = 125
SEED = 42

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "results", "asrl_probe.json")


class InstrumentedASRL(ActionSpaceRL):
    """Records what the learner sees at each decision point."""

    def __init__(self, *a, **kw):
        super().__init__(*a, **kw)
        self.decisions = []
        self.q_snapshots = []
        self._interval_hits = 0
        self._interval_n = 0

    def update_on_request(self, content_id, was_hit):
        self._interval_hits += 1 if was_hit else 0
        self._interval_n += 1

        before = self.total_requests
        super().update_on_request(content_id, was_hit)

        if (before + 1) % self.decision_interval == 0:
            state = self._get_state()
            q = self.q[state].copy()
            self.decisions.append(
                {
                    "t": self.total_requests,
                    "state": list(state),
                    "action": int(self.action_idx),
                    "q": [float(x) for x in q],
                    "interval_hit_rate": self._interval_hits / max(self._interval_n, 1),
                }
            )
            self.q_snapshots.append([float(x) for x in q])
            self._interval_hits = 0
            self._interval_n = 0


def run(policy, requests):
    # CacheSimulator.request() already calls policy.update_on_request().
    # Calling it here as well double-counts every update.
    sim = CacheSimulator(CAPACITY)
    for cid in requests:
        sim.request(cid, policy)
    return sim.get_hit_rate()


def fixed_weight_baseline(requests, wR, wF):
    """What each action scores on its own, with no learner at all."""

    class Fixed(ActionSpaceRL):
        def __init__(self):
            super().__init__(seed=SEED)
            self.actions = [type(self.actions[0])("Fixed", wR, wF)]
            self.action_idx = 0

        def update_on_request(self, content_id, was_hit):
            self.total_requests += 1
            if was_hit:
                self.total_hits += 1

    return run(Fixed(), requests)


if __name__ == "__main__":
    gen = MixedPatternGenerator(num_contents=NUM_CONTENTS, seed=SEED)
    requests, _ = gen.generate_mixed_workload(total_requests=TOTAL_REQUESTS)

    print("\n=== instrumented AS-RL ===")
    pol = InstrumentedASRL(
        learning_rate=0.2, discount=0.0, epsilon=0.15,
        decision_interval=200, hit_window=400, seed=SEED,
    )
    hr = run(pol, requests)
    print(f"  hit rate: {hr:.4%}")
    print(f"  decisions: {len(pol.decisions)}")

    chosen = Counter(d["action"] for d in pol.decisions)
    names = [a.name for a in pol.actions]
    print("\n  action selection distribution:")
    for i, n in enumerate(names):
        c = chosen.get(i, 0)
        print(f"    {n:<16} {c:4d}  ({100.0*c/max(len(pol.decisions),1):5.1f}%)")

    qs = np.array(pol.q_snapshots)
    print(f"\n  Q value spread across all snapshots:")
    print(f"    min={qs.min():.3f} max={qs.max():.3f} mean={qs.mean():.3f} std={qs.std():.3f}")
    print(f"    pct of Q values that are exactly 0 or 1: "
          f"{100.0*np.mean((qs < 1e-9) | (qs > 1-1e-9)):.1f}%")

    ihr = np.array([d["interval_hit_rate"] for d in pol.decisions])
    qchosen = np.array([d["q"][d["action"]] for d in pol.decisions])
    print(f"\n  true interval hit rate: mean={ihr.mean():.3f} std={ihr.std():.3f}")
    print(f"  Q of chosen action:     mean={qchosen.mean():.3f} std={qchosen.std():.3f}")
    corr = float(np.corrcoef(ihr, qchosen)[0, 1])
    print(f"  correlation(Q, true interval hit rate) = {corr:.3f}")

    print("\n=== each action run alone, no learning ===")
    fixed = {}
    for name, wR, wF in [
        ("RecencyHeavy", 0.85, 0.15),
        ("Balanced", 0.60, 0.40),
        ("FrequencyHeavy", 0.40, 0.60),
    ]:
        f = fixed_weight_baseline(requests, wR, wF)
        fixed[name] = f
        print(f"  {name:<16} {f:.4%}")

    best = max(fixed.values())
    print(f"\n  best fixed action: {best:.4%}")
    print(f"  AS-RL with learning: {hr:.4%}")
    print(f"  learning costs: {(hr-best)*100:+.2f} pp vs just picking the best action")

    payload = {
        "asrl_hit_rate": hr,
        "action_distribution": {names[i]: chosen.get(i, 0) for i in range(len(names))},
        "n_decisions": len(pol.decisions),
        "q_stats": {
            "min": float(qs.min()), "max": float(qs.max()),
            "mean": float(qs.mean()), "std": float(qs.std()),
            "pct_saturated": float(100.0*np.mean((qs < 1e-9) | (qs > 1-1e-9))),
        },
        "corr_q_vs_true_interval_hit_rate": corr,
        "fixed_action_hit_rates": fixed,
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=1)
    print(f"\nWrote {OUT}")
