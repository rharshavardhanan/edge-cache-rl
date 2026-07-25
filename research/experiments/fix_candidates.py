#!/usr/bin/env python3
"""
Candidate fixes for the two confirmed root causes, measured independently.

RC1  The recency term underflows. score uses exp(-recency/20) but the median
     recency of a cached item is 492, so exp(-492/20) is about 1e-11. The
     weight wR multiplies a number that is effectively zero, which is why the
     three AS-RL actions all land within 0.44 pp of each other.

     Fix: give the decay a scale the policy learns from what it actually sees,
     instead of the hard-coded 20. Tracked as an EMA of observed recency.

RC2  AS-RL credits reward per request. update_on_request runs a Q-update on
     every single request using that request's 0/1 outcome with lr=0.2, so
     between decisions it is an EMA with a ~5 request time constant. At the
     decision point Q reflects the last few requests, not the action's tenure.
     Measured correlation with the action's true interval hit rate: 0.181.

     Fix: accumulate the interval, one Q-update per decision, reward = the
     action's hit rate over the interval it was actually in charge of.

Run:  python3 research/experiments/fix_candidates.py
"""

import json
import os
import random
import sys
from collections import defaultdict, deque

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from cache_simulator import CacheSimulator  # noqa: E402
from mixed_pattern_generator import MixedPatternGenerator  # noqa: E402
from policies.lru import LRU  # noqa: E402
from policies.lfu import LFU  # noqa: E402
from policies.asRL import ActionSpaceRL  # noqa: E402
from policies.adaptive_rl_agent import AdaptiveRLAgent  # noqa: E402

NUM_CONTENTS = 10000
TOTAL_REQUESTS = 150000
CAPACITY = 125
SEED = 42

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "results", "fix_candidates.json")


class ScaledRecencyMixin:
    """RC1 fix: learn the recency scale instead of hard-coding 20."""

    def _init_scale(self, initial=200.0, alpha=0.01):
        self._recency_scale = float(initial)
        self._scale_alpha = float(alpha)

    def _observe_recency(self, cache, current_time):
        if not cache:
            return
        # Median is robust to the long tail of stale entries.
        rec = np.median([current_time - m["last_used"] for m in cache.values()])
        self._recency_scale += self._scale_alpha * (float(rec) - self._recency_scale)
        self._recency_scale = max(1.0, self._recency_scale)


class ASRL_RC1(ScaledRecencyMixin, ActionSpaceRL):
    """AS-RL with the recency scale fixed, credit assignment untouched."""

    def __init__(self, **kw):
        super().__init__(**kw)
        self.name = "AS-RL (RC1)"
        self._init_scale()

    def _compute_score(self, meta, current_time, action):
        recency = current_time - meta["last_used"]
        frequency = meta["frequency"]
        recency_score = float(np.exp(-recency / self._recency_scale))
        freq_score = float(np.log1p(frequency))
        bonus = 0.0
        if recency < 30:
            bonus = (frequency / max(recency, 1)) * 2.0
        return (action.recency_weight * recency_score
                + action.frequency_weight * freq_score + bonus)

    def evict(self, cache, current_time):
        self._observe_recency(cache, current_time)
        return super().evict(cache, current_time)


class ASRL_RC2(ActionSpaceRL):
    """AS-RL with interval credit assignment, recency scale untouched."""

    def __init__(self, **kw):
        super().__init__(**kw)
        self.name = "AS-RL (RC2)"
        self._interval_hits = 0
        self._interval_n = 0

    def update_on_request(self, content_id, was_hit):
        self.total_requests += 1
        if was_hit:
            self.total_hits += 1
            self.recent_hits.append(1)
            self._interval_hits += 1
        else:
            self.total_misses += 1
            self.recent_hits.append(0)
        self._interval_n += 1

        if self.total_requests % self.decision_interval != 0:
            return

        state = self._get_state()
        reward = self._interval_hits / max(self._interval_n, 1)
        if self._prev_state is not None and self._prev_action is not None:
            self._update_q(self._prev_state, self._prev_action, reward, state)

        a = self._choose_action(state)
        self.action_idx = a
        self._prev_state = state
        self._prev_action = a
        self._interval_hits = 0
        self._interval_n = 0


class ASRL_BOTH(ScaledRecencyMixin, ASRL_RC2):
    """Both fixes."""

    def __init__(self, **kw):
        super().__init__(**kw)
        self.name = "AS-RL (both)"
        self._init_scale()

    def _compute_score(self, meta, current_time, action):
        recency = current_time - meta["last_used"]
        frequency = meta["frequency"]
        recency_score = float(np.exp(-recency / self._recency_scale))
        freq_score = float(np.log1p(frequency))
        bonus = 0.0
        if recency < 30:
            bonus = (frequency / max(recency, 1)) * 2.0
        return (action.recency_weight * recency_score
                + action.frequency_weight * freq_score + bonus)

    def evict(self, cache, current_time):
        self._observe_recency(cache, current_time)
        return super(ASRL_RC2, self).evict(cache, current_time)


class AdaptiveRL_RC1(ScaledRecencyMixin, AdaptiveRLAgent):
    """Adaptive-RL with the recency scale fixed."""

    def __init__(self, **kw):
        super().__init__(**kw)
        self.name = "Adaptive-RL (RC1)"
        self._init_scale()

    def compute_score(self, meta, current_time):
        recency = current_time - meta["last_used"]
        frequency = meta["frequency"]
        recency_score = float(np.exp(-recency / self._recency_scale))
        freq_score = float(np.log1p(frequency))
        bonus = 0.0
        if recency < 30:
            bonus = (frequency / max(recency, 1)) * 2.0
        if self.shift_detected:
            recency_score *= 3.0
            bonus *= 2.0
        return (self.recency_weight * recency_score
                + self.frequency_weight * freq_score + bonus)

    def evict(self, cache, current_time):
        self._observe_recency(cache, current_time)
        return super().evict(cache, current_time)


def run(policy, requests):
    # CacheSimulator.request() already calls policy.update_on_request().
    # Calling it here as well double-counts every update and halves the
    # effective adaptation and decision intervals.
    sim = CacheSimulator(CAPACITY)
    for cid in requests:
        sim.request(cid, policy)
    return sim.get_hit_rate()


if __name__ == "__main__":
    gen = MixedPatternGenerator(num_contents=NUM_CONTENTS, seed=SEED)
    requests, _ = gen.generate_mixed_workload(total_requests=TOTAL_REQUESTS)

    kw = dict(learning_rate=0.2, discount=0.0, epsilon=0.15,
              decision_interval=200, hit_window=400, seed=SEED)
    akw = dict(learning_rate=0.12, initial_recency_weight=0.55,
               initial_frequency_weight=0.45)

    cases = [
        ("LRU (baseline)", lambda: LRU()),
        ("LFU (baseline)", lambda: LFU()),
        ("AS-RL (committed)", lambda: ActionSpaceRL(**kw)),
        ("AS-RL (RC1 scale)", lambda: ASRL_RC1(**kw)),
        ("AS-RL (RC2 credit)", lambda: ASRL_RC2(**kw)),
        ("AS-RL (both)", lambda: ASRL_BOTH(**kw)),
        ("Adaptive-RL (committed)", lambda: AdaptiveRLAgent(**akw)),
        ("Adaptive-RL (RC1 scale)", lambda: AdaptiveRL_RC1(**akw)),
    ]

    out = {}
    print()
    for name, make in cases:
        hr = run(make(), requests)
        out[name] = hr
        print(f"  {name:<26} {hr:.4%}")

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, indent=1)
    print(f"\nWrote {OUT}")
