#!/usr/bin/env python3
"""
Final comparison, both seeds.

The ablation found that a fixed policy with the recency decay set to the
workload's actual recency scale and the bonus removed reaches 47.2%, which is
better than any of the learned variants. This checks that on both seeds and
against every other candidate, so the conclusion is not a single-seed artifact.

Run:  python3 research/experiments/final_compare.py
"""

import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from cache_simulator import CacheSimulator  # noqa: E402
from mixed_pattern_generator import MixedPatternGenerator  # noqa: E402
from policies.lru import LRU  # noqa: E402
from policies.lfu import LFU  # noqa: E402
from policies.asRL import ActionSpaceRL  # noqa: E402
from policies.adaptive_rl_agent import AdaptiveRLAgent  # noqa: E402

sys.path.insert(0, os.path.dirname(__file__))
from fix_candidates import ASRL_RC1, ScaledRecencyMixin  # noqa: E402

NUM_CONTENTS = 10000
TOTAL_REQUESTS = 150000
CAPACITY = 125
SEEDS = [42, 123]

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "results", "final_compare.json")


class ScoreOnly:
    """
    No learning at all. Fixed weights, recency decay tracked from what the
    cache actually looks like, optional bonus. This is the control that tells
    us how much of the result the learning is responsible for.
    """

    def __init__(self, wR=0.6, wF=0.4, use_bonus=False, fixed_decay=None,
                 name="Score-only"):
        self.name = name
        self.wR, self.wF = wR, wF
        self.use_bonus = use_bonus
        self.fixed_decay = fixed_decay
        self._recency_scale = 200.0
        self._alpha = 0.01
        self.total_requests = 0

    def _scale(self):
        return self.fixed_decay if self.fixed_decay else self._recency_scale

    def evict(self, cache, current_time):
        if not cache:
            return None
        if self.fixed_decay is None:
            rec = np.median([current_time - m["last_used"] for m in cache.values()])
            self._recency_scale += self._alpha * (float(rec) - self._recency_scale)
            self._recency_scale = max(1.0, self._recency_scale)

        scale = self._scale()
        best, best_s = None, None
        for c, m in cache.items():
            recency = current_time - m["last_used"]
            freq = m["frequency"]
            s = self.wR * float(np.exp(-recency / scale)) + self.wF * float(np.log1p(freq))
            if self.use_bonus and recency < 30:
                s += (freq / max(recency, 1)) * 2.0
            if best_s is None or s < best_s:
                best_s, best = s, c
        return best

    def update_on_request(self, content_id, was_hit):
        self.total_requests += 1


class AdaptiveRL_ScaleNoShiftBoost(ScaledRecencyMixin, AdaptiveRLAgent):
    """
    Adaptive-RL with the recency scale fixed AND the shift multiplier removed.

    Hypothesis: the x3 boost on recency_score was harmless while the term was
    about 1e-11, and becomes harmful once the term is real.
    """

    def __init__(self, **kw):
        super().__init__(**kw)
        self.name = "Adaptive-RL (scale, no shift boost)"
        self._init_scale()

    def compute_score(self, meta, current_time):
        recency = current_time - meta["last_used"]
        frequency = meta["frequency"]
        recency_score = float(np.exp(-recency / self._recency_scale))
        freq_score = float(np.log1p(frequency))
        bonus = 0.0
        if recency < 30:
            bonus = (frequency / max(recency, 1)) * 2.0
        return self.recency_weight * recency_score + self.frequency_weight * freq_score + bonus

    def evict(self, cache, current_time):
        self._observe_recency(cache, current_time)
        return super().evict(cache, current_time)


def belady(requests, capacity):
    n = len(requests)
    next_use = [n] * n
    last = {}
    for i in range(n - 1, -1, -1):
        next_use[i] = last.get(requests[i], n)
        last[requests[i]] = i
    cache = {}
    hits = 0
    for i, cid in enumerate(requests):
        if cid in cache:
            hits += 1
        elif len(cache) >= capacity:
            del cache[max(cache, key=lambda c: cache[c])]
        cache[cid] = next_use[i]
    return hits / n


def run(policy, requests):
    sim = CacheSimulator(CAPACITY)
    for cid in requests:
        sim.request(cid, policy)
    return sim.get_hit_rate()


if __name__ == "__main__":
    kw = dict(learning_rate=0.2, discount=0.0, epsilon=0.15,
              decision_interval=200, hit_window=400)
    akw = dict(learning_rate=0.12, initial_recency_weight=0.55,
               initial_frequency_weight=0.45)

    cases = [
        ("LRU", lambda s: LRU()),
        ("LFU", lambda s: LFU()),
        ("AS-RL (committed)", lambda s: ActionSpaceRL(seed=s, **kw)),
        ("Adaptive-RL (committed)", lambda s: AdaptiveRLAgent(**akw)),
        ("AS-RL (scale fix)", lambda s: ASRL_RC1(seed=s, **kw)),
        ("Adaptive-RL (scale, no shift boost)",
         lambda s: AdaptiveRL_ScaleNoShiftBoost(**akw)),
        ("Score-only, scale, bonus",
         lambda s: ScoreOnly(use_bonus=True, name="Score-only+bonus")),
        ("Score-only, scale, no bonus",
         lambda s: ScoreOnly(use_bonus=False, name="Score-only")),
        ("Score-only, decay=1000, no bonus",
         lambda s: ScoreOnly(use_bonus=False, fixed_decay=1000.0)),
    ]

    out = {}
    for seed in SEEDS:
        gen = MixedPatternGenerator(num_contents=NUM_CONTENTS, seed=seed)
        requests, _ = gen.generate_mixed_workload(total_requests=TOTAL_REQUESTS)
        opt = belady(requests, CAPACITY)
        row = {"belady_optimal": opt}
        print(f"\n===== seed {seed}  (Belady optimal {opt:.4%}) =====")
        for name, make in cases:
            hr = run(make(seed), requests)
            row[name] = hr
            head = (hr - row.get("LRU", hr)) / (opt - row.get("LRU", hr)) * 100 \
                if "LRU" in row and opt != row["LRU"] else 0.0
            print(f"  {name:<38} {hr:.4%}   headroom {head:6.1f}%")
        out[str(seed)] = row

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, indent=1)
    print(f"\nWrote {OUT}")
