#!/usr/bin/env python3
"""
Correctness checks for ByteCacheSimulator.

The important one is the equivalence test: with every object the same size, a
byte-limited cache of N*s bytes must behave exactly like a slot-limited cache
of N slots. If that holds, any difference seen in the size-aware experiment is
caused by size heterogeneity and not by a difference between the two
simulators.

Run:  python3 research/experiments/test_byte_simulator.py
"""

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from byte_cache_simulator import ByteCacheSimulator  # noqa: E402
from cache_simulator import CacheSimulator  # noqa: E402
from mixed_pattern_generator import MixedPatternGenerator  # noqa: E402
from policies.lru import LRU  # noqa: E402
from policies.lfu import LFU  # noqa: E402


def test_hand_worked_accounting():
    sizes = {1: 50, 2: 50, 3: 100, 4: 150}
    sim = ByteCacheSimulator(100, lambda c: sizes[c])
    pol = LRU()
    seq = [1, 2, 1, 3, 1, 4, 1]
    for c in seq:
        sim.request(c, pol)

    st = sim.get_stats()
    assert abs(st["object_hit_rate"] - 2 / 7) < 1e-12, st["object_hit_rate"]
    expected_bhr = 100 / sum(sizes[c] for c in seq)
    assert abs(st["byte_hit_rate"] - expected_bhr) < 1e-12, st["byte_hit_rate"]
    # Object 4 is larger than the whole cache and must be refused, not admitted.
    assert st["skipped_admissions"] == 1
    assert st["used_bytes"] <= 100
    print("  hand-worked accounting            OK")


def test_never_exceeds_capacity():
    sizes = {i: (i % 7 + 1) * 37 for i in range(200)}
    sim = ByteCacheSimulator(1000, lambda c: sizes[c])
    pol = LRU()
    for i in range(5000):
        sim.request(i % 200, pol)
        assert sim.used_bytes <= 1000
        assert sim.used_bytes == sum(m["size"] for m in sim.cache.values())
    print("  capacity and bookkeeping invariant OK")


def test_uniform_sizes_match_slot_model(requests):
    for name, make in [("LRU", LRU), ("LFU", LFU)]:
        slot_sim = CacheSimulator(125)
        p = make()
        for c in requests:
            slot_sim.request(c, p)

        byte_sim = ByteCacheSimulator(125 * 100, lambda c: 100)
        p2 = make()
        for c in requests:
            byte_sim.request(c, p2)

        a, b = slot_sim.get_hit_rate(), byte_sim.get_hit_rate()
        assert abs(a - b) < 1e-12, f"{name}: slot {a} vs byte {b}"
        print(f"  {name} uniform-size equivalence      OK  ({a:.4%})")


if __name__ == "__main__":
    print("\nByteCacheSimulator checks")
    test_hand_worked_accounting()
    test_never_exceeds_capacity()

    gen = MixedPatternGenerator(num_contents=10000, seed=42)
    requests, _ = gen.generate_mixed_workload(total_requests=150000)
    test_uniform_sizes_match_slot_model(requests)

    print("\nall checks passed\n")
