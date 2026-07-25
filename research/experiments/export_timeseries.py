#!/usr/bin/env python3
"""
Export the per-window hit-rate series for the website.

The committed matplotlib plots draw Adaptive-RL and AS-RL in the same grey, so
the two learned policies cannot be told apart. Rather than ship that image, the
site re-plots the same run natively. This script produces the data it needs.

Output: results/timeseries_seed42.json

Run:  python3 experiments/export_timeseries.py
"""

import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from mixed_pattern_generator import MixedPatternGenerator  # noqa: E402
from evaluator import Evaluator  # noqa: E402
from policies.lru import LRU  # noqa: E402
from policies.lfu import LFU  # noqa: E402
from policies.adaptive_rl_agent import AdaptiveRLAgent  # noqa: E402
from policies.asRL import ActionSpaceRL  # noqa: E402
from policies.score_only import ScoreOnly  # noqa: E402
from policies.optimal import belady_hit_rate  # noqa: E402

NUM_CONTENTS = 10000
TOTAL_REQUESTS = 150000
CACHE_CAPACITY = 125
WINDOW_SIZE = 1000
SEED = 42

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "results", "timeseries_seed42.json")


def main() -> None:
    gen = MixedPatternGenerator(num_contents=NUM_CONTENTS, seed=SEED)
    requests, pattern_info = gen.generate_mixed_workload(
        total_requests=TOTAL_REQUESTS
    )

    policies = [
        LRU(),
        LFU(),
        AdaptiveRLAgent(
            learning_rate=0.12,
            initial_recency_weight=0.55,
            initial_frequency_weight=0.45,
        ),
        ActionSpaceRL(
            learning_rate=0.2,
            discount=0.0,
            epsilon=0.15,
            decision_interval=200,
            hit_window=400,
            seed=SEED,
        ),
        ScoreOnly(),
    ]

    evaluator = Evaluator(cache_capacity=CACHE_CAPACITY)
    results = evaluator.compare_policies(policies, requests, WINDOW_SIZE)

    optimal = belady_hit_rate(requests, CACHE_CAPACITY)
    print(f"\nBelady optimal: {optimal:.4%}")

    payload = {
        "belady_optimal": optimal,
        "config": {
            "num_contents": NUM_CONTENTS,
            "total_requests": TOTAL_REQUESTS,
            "cache_capacity": CACHE_CAPACITY,
            "window_size": WINDOW_SIZE,
            "seed": SEED,
        },
        "note": (
            "hit_rate_history is the cumulative hit rate sampled every "
            f"{WINDOW_SIZE} requests, matching Evaluator.evaluate_policy."
        ),
        "series": {
            name: {
                "final_hit_rate": r["final_hit_rate"],
                "average_latency": r["average_latency"],
                "hit_rate_history": r["hit_rate_history"],
            }
            for name, r in results.items()
        },
        "rl_stats": {
            name: r["rl_stats"] for name, r in results.items() if "rl_stats" in r
        },
    }

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=1)

    print(f"\nWrote {OUT}")
    for name, r in results.items():
        print(f"  {name:<14} final={r['final_hit_rate']:.4%}  "
              f"points={len(r['hit_rate_history'])}")


if __name__ == "__main__":
    main()
