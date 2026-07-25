#!/usr/bin/env python3
"""
Ablation on the shared scoring function.

    score = wR * exp(-recency/20) + wF * log1p(frequency) + bonus
    bonus = (frequency / max(recency,1)) * 2.0   if recency < 30 else 0

The diagnostic showed the median cached item has recency 492, so
exp(-492/20) is about 1e-11. If the recency term is effectively zero, then wR
multiplies nothing and sweeping it should not move the hit rate. That would
mean the learned weights are inert and the hard-coded bonus is doing the work.

This sweeps wR and ablates each term to find out which one matters.

Run:  python3 research/experiments/ablation.py
"""

import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from mixed_pattern_generator import MixedPatternGenerator  # noqa: E402

NUM_CONTENTS = 10000
TOTAL_REQUESTS = 150000
CAPACITY = 125
SEED = 42

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "results", "ablation.json")


def replay(requests, capacity, wR, wF, use_bonus=True, use_recency=True,
           use_frequency=True, decay=20.0):
    """Run the scoring policy directly. Returns hit rate."""
    cache = {}
    t = 0
    hits = 0

    for cid in requests:
        t += 1
        meta = cache.get(cid)
        if meta is not None:
            hits += 1
            meta["last_used"] = t
            meta["frequency"] += 1
            continue

        if len(cache) >= capacity:
            best = None
            best_score = None
            for c, m in cache.items():
                recency = t - m["last_used"]
                freq = m["frequency"]
                s = 0.0
                if use_recency:
                    s += wR * float(np.exp(-recency / decay))
                if use_frequency:
                    s += wF * float(np.log1p(freq))
                if use_bonus and recency < 30:
                    s += (freq / max(recency, 1)) * 2.0
                if best_score is None or s < best_score:
                    best_score, best = s, c
            del cache[best]

        cache[cid] = {"last_used": t, "frequency": 1}

    return hits / len(requests)


if __name__ == "__main__":
    gen = MixedPatternGenerator(num_contents=NUM_CONTENTS, seed=SEED)
    requests, _ = gen.generate_mixed_workload(total_requests=TOTAL_REQUESTS)

    results = {}

    print("\n=== 1. sweep the recency weight, everything else unchanged ===")
    sweep = {}
    for wR in [0.1, 0.3, 0.5, 0.6, 0.7, 0.85, 0.9]:
        hr = replay(requests, CAPACITY, wR, 1.0 - wR)
        sweep[wR] = hr
        print(f"  wR={wR:.2f} wF={1-wR:.2f}   hit rate {hr:.4%}")
    spread = (max(sweep.values()) - min(sweep.values())) * 100
    print(f"\n  spread across the entire weight range: {spread:.3f} pp")
    results["weight_sweep"] = sweep
    results["weight_sweep_spread_pp"] = spread

    print("\n=== 2. ablate each term (weights fixed at 0.60/0.40) ===")
    ab = {}
    ab["all_terms"] = replay(requests, CAPACITY, 0.6, 0.4)
    ab["no_bonus"] = replay(requests, CAPACITY, 0.6, 0.4, use_bonus=False)
    ab["no_recency_term"] = replay(requests, CAPACITY, 0.6, 0.4, use_recency=False)
    ab["no_frequency_term"] = replay(requests, CAPACITY, 0.6, 0.4, use_frequency=False)
    ab["bonus_only"] = replay(requests, CAPACITY, 0.6, 0.4, use_recency=False,
                              use_frequency=False)
    for k, v in ab.items():
        print(f"  {k:<22} {v:.4%}")
    print(f"\n  removing the bonus costs {(ab['no_bonus']-ab['all_terms'])*100:+.2f} pp")
    print(f"  removing the recency term costs {(ab['no_recency_term']-ab['all_terms'])*100:+.2f} pp")
    results["ablation"] = ab

    print("\n=== 3. what if the recency decay actually matched the workload? ===")
    decays = {}
    for d in [20.0, 100.0, 500.0, 1000.0, 5000.0]:
        hr = replay(requests, CAPACITY, 0.6, 0.4, use_bonus=False, decay=d)
        decays[d] = hr
        print(f"  decay={d:>7.0f} (no bonus)   hit rate {hr:.4%}")
    results["decay_sweep_no_bonus"] = decays

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=1)
    print(f"\nWrote {OUT}")
