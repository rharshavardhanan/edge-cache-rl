#!/usr/bin/env python3
"""
Size-aware comparison.

Objects now have heavy-tailed sizes and the cache is limited by bytes rather
than by a count of slots. Two metrics are reported because they disagree:

  object hit rate  what a user feels per request
  byte hit rate    what the origin bill and the WAN link feel

Byte capacity is set to the same fraction of the total footprint that the old
slot cache held of the catalogue (125 of 10,000 items, 1.25%), so the numbers
are comparable to the earlier runs.

Run:  python3 research/experiments/size_aware.py
"""

import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from byte_cache_simulator import ByteCacheSimulator  # noqa: E402
from mixed_pattern_generator import MixedPatternGenerator  # noqa: E402
from object_sizes import build_size_table, describe  # noqa: E402
from policies.lru import LRU  # noqa: E402
from policies.lfu import LFU  # noqa: E402
from policies.asRL import ActionSpaceRL  # noqa: E402
from policies.adaptive_rl_agent import AdaptiveRLAgent  # noqa: E402
from policies.score_only import ScoreOnly  # noqa: E402
from policies.score_only_size import ScoreOnlySize  # noqa: E402
from policies.greedy_dual_size import GreedyDualSize  # noqa: E402

NUM_CONTENTS = 10000
TOTAL_REQUESTS = 150000
CAPACITY_FRACTION = 125 / 10000  # same share of the catalogue as before
SEEDS = [42, 123]

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "results", "size_aware.json")


def opt_approx(requests, sizes, capacity_bytes):
    """
    Furthest-next-use, applied until the object fits.

    With variable object sizes this is NOT optimal. Offline optimal caching
    with sizes is NP-hard, so this is an upper reference that a real policy can
    occasionally beat on byte hit rate. It is labelled as an approximation
    everywhere it is reported.
    """
    n = len(requests)
    next_use = [n] * n
    last = {}
    for i in range(n - 1, -1, -1):
        next_use[i] = last.get(requests[i], n)
        last[requests[i]] = i

    cache = {}  # cid -> next use
    used = 0
    hits = 0
    hit_bytes = 0
    total_bytes = 0

    for i, cid in enumerate(requests):
        size = sizes[cid]
        total_bytes += size
        if cid in cache:
            hits += 1
            hit_bytes += size
            cache[cid] = next_use[i]
            continue
        if size > capacity_bytes:
            continue
        while used + size > capacity_bytes and cache:
            victim = max(cache, key=lambda c: cache[c])
            used -= sizes[victim]
            del cache[victim]
        if used + size <= capacity_bytes:
            cache[cid] = next_use[i]
            used += size

    return hits / n, (hit_bytes / total_bytes if total_bytes else 0.0)


def run(policy, requests, sizes, capacity_bytes):
    sim = ByteCacheSimulator(capacity_bytes, lambda c: sizes[c])
    for cid in requests:
        sim.request(cid, policy)
    return sim.get_stats()


def main():
    out = {}

    for seed in SEEDS:
        gen = MixedPatternGenerator(num_contents=NUM_CONTENTS, seed=seed)
        requests, _ = gen.generate_mixed_workload(total_requests=TOTAL_REQUESTS)

        sizes = build_size_table(range(NUM_CONTENTS), seed=seed)
        stats = describe(sizes)
        capacity_bytes = int(stats["total_bytes"] * CAPACITY_FRACTION)

        print(f"\n===== seed {seed} =====")
        print(f"  objects           {stats['objects']:,}")
        print(f"  median size       {stats['median_bytes']:,.0f} B")
        print(f"  mean size         {stats['mean_bytes']:,.0f} B")
        print(f"  p99 size          {stats['p99_bytes']:,.0f} B")
        print(f"  max size          {stats['max_bytes']:,} B")
        print(f"  total footprint   {stats['total_bytes']/1e9:.2f} GB")
        print(f"  largest 1% hold   {stats['top1pct_share_of_bytes']:.1%} of all bytes")
        print(f"  cache capacity    {capacity_bytes/1e6:.1f} MB "
              f"({CAPACITY_FRACTION:.2%} of footprint)")

        kw = dict(learning_rate=0.2, discount=0.0, epsilon=0.15,
                  decision_interval=200, hit_window=400, seed=seed)
        akw = dict(learning_rate=0.12, initial_recency_weight=0.55,
                   initial_frequency_weight=0.45)

        cases = [
            ("LRU", lambda: LRU()),
            ("LFU", lambda: LFU()),
            ("Adaptive-RL", lambda: AdaptiveRLAgent(**akw)),
            ("AS-RL", lambda: ActionSpaceRL(**kw)),
            ("Score-only (size blind)", lambda: ScoreOnly()),
            ("Score-only/size^0.5", lambda: ScoreOnlySize(size_exponent=0.5)),
            ("Score-only/size^1", lambda: ScoreOnlySize(size_exponent=1.0)),
            ("GreedyDual-Size(unit)", lambda: GreedyDualSize(cost="unit")),
            ("GreedyDual-Size(size)", lambda: GreedyDualSize(cost="size")),
        ]

        row = {"size_stats": stats, "capacity_bytes": capacity_bytes, "policies": {}}

        ohr_opt, bhr_opt = opt_approx(requests, sizes, capacity_bytes)
        row["opt_approx"] = {"object_hit_rate": ohr_opt, "byte_hit_rate": bhr_opt}
        print(f"\n  {'policy':<26} {'object HR':>10} {'byte HR':>10} {'evict/miss':>11}")
        print(f"  {'OPT-approx (not optimal)':<26} {ohr_opt:>9.2%} {bhr_opt:>10.2%} {'-':>11}")

        for name, make in cases:
            st = run(make(), requests, sizes, capacity_bytes)
            row["policies"][name] = st
            print(f"  {name:<26} {st['object_hit_rate']:>9.2%} "
                  f"{st['byte_hit_rate']:>10.2%} {st['evictions_per_miss']:>11.2f}")

        out[str(seed)] = row

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, indent=1)
    print(f"\nWrote {OUT}")


if __name__ == "__main__":
    main()
