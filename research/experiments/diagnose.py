#!/usr/bin/env python3
"""
Diagnostics for "why are the hit rates low?".

Answers three questions with measurements rather than argument:

  1. What is the ceiling? Belady's optimal offline policy (evict whatever is
     needed furthest in the future) on the exact same request stream.
  2. How much of the workload is unhittable by construction? Compulsory misses
     and single-occurrence items.
  3. Inside the scoring function, which term actually decides the eviction?

Run:  python3 research/experiments/diagnose.py
"""

import heapq
import json
import os
import sys
from collections import Counter, defaultdict

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from mixed_pattern_generator import MixedPatternGenerator  # noqa: E402

import numpy as np  # noqa: E402

NUM_CONTENTS = 10000
TOTAL_REQUESTS = 150000
CAPACITY = 125
SEED = 42

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "results", "diagnosis.json")


def belady_optimal(requests, capacity):
    """
    Offline optimal. Evict the resident whose next use is furthest away.
    Lazy-deletion heap keyed by negative next-use index.
    """
    n = len(requests)

    # next_use[i] = next index > i with the same id, or n if never again.
    next_use = [n] * n
    last_seen = {}
    for i in range(n - 1, -1, -1):
        cid = requests[i]
        next_use[i] = last_seen.get(cid, n)
        last_seen[cid] = i

    cache = set()
    heap = []  # (-next_use, cid)
    hits = 0

    for i, cid in enumerate(requests):
        if cid in cache:
            hits += 1
        else:
            if len(cache) >= capacity:
                # Pop until we find an entry whose key is still current.
                while heap:
                    neg_next, victim = heapq.heappop(heap)
                    if victim in cache and -neg_next == current_next[victim]:
                        cache.discard(victim)
                        break
            cache.add(cid)
        current_next[cid] = next_use[i]
        heapq.heappush(heap, (-next_use[i], cid))

    return hits / n


def belady_optimal_simple(requests, capacity):
    """
    Same policy, written without the shared-state heap so it is obviously
    correct. Used to cross-check the fast version on a prefix.
    """
    n = len(requests)
    next_use = [n] * n
    last_seen = {}
    for i in range(n - 1, -1, -1):
        cid = requests[i]
        next_use[i] = last_seen.get(cid, n)
        last_seen[cid] = i

    cache = {}  # cid -> next use index
    hits = 0
    for i, cid in enumerate(requests):
        if cid in cache:
            hits += 1
        elif len(cache) >= capacity:
            victim = max(cache, key=lambda c: cache[c])
            del cache[victim]
        cache[cid] = next_use[i]
    return hits / n


def workload_limits(requests):
    counts = Counter(requests)
    n = len(requests)
    distinct = len(counts)
    singletons = sum(1 for c in counts.values() if c == 1)
    # A first-ever access can never hit, whatever the policy does.
    compulsory = distinct
    # Requests to items that are never requested again anywhere in the trace.
    singleton_requests = singletons
    return {
        "total_requests": n,
        "distinct_items": distinct,
        "singleton_items": singletons,
        "compulsory_misses": compulsory,
        "compulsory_miss_pct": 100.0 * compulsory / n,
        "max_possible_hit_rate": 100.0 * (n - compulsory) / n,
        "singleton_request_pct": 100.0 * singleton_requests / n,
    }


def score_term_audit(requests, capacity, wR=0.60, wF=0.40, sample_every=500):
    """
    Replay the stream with the shared scoring function and record, at each
    eviction, how big each term of the score is for the item actually evicted
    and across the cache. This shows which term is deciding.
    """
    cache = {}
    t = 0
    rec_scores, freq_scores, bonuses = [], [], []
    recencies = []
    bonus_active_evictions = 0
    evictions = 0

    for cid in requests:
        t += 1
        if cid in cache:
            cache[cid]["last_used"] = t
            cache[cid]["frequency"] += 1
            continue

        if len(cache) >= capacity:
            best = None
            best_score = None
            any_bonus = False
            for c, meta in cache.items():
                recency = t - meta["last_used"]
                freq = meta["frequency"]
                r = float(np.exp(-recency / 20.0))
                f = float(np.log1p(freq))
                b = (freq / max(recency, 1)) * 2.0 if recency < 30 else 0.0
                if b > 0:
                    any_bonus = True
                s = wR * r + wF * f + b
                if best_score is None or s < best_score:
                    best_score, best = s, c

            evictions += 1
            if any_bonus:
                bonus_active_evictions += 1

            if evictions % sample_every == 0:
                for c, meta in cache.items():
                    recency = t - meta["last_used"]
                    freq = meta["frequency"]
                    recencies.append(recency)
                    rec_scores.append(wR * float(np.exp(-recency / 20.0)))
                    freq_scores.append(wF * float(np.log1p(freq)))
                    bonuses.append((freq / max(recency, 1)) * 2.0 if recency < 30 else 0.0)

            del cache[best]

        cache[cid] = {"last_used": t, "frequency": 1}

    rec = np.array(rec_scores)
    frq = np.array(freq_scores)
    bon = np.array(bonuses)
    recn = np.array(recencies)

    return {
        "sampled_cache_entries": int(rec.size),
        "median_recency_of_cached_item": float(np.median(recn)),
        "pct_cached_items_with_recency_over_100": float(100.0 * np.mean(recn > 100)),
        "recency_term": {
            "mean": float(rec.mean()),
            "median": float(np.median(rec)),
            "pct_effectively_zero_below_1e-6": float(100.0 * np.mean(rec < 1e-6)),
        },
        "frequency_term": {
            "mean": float(frq.mean()),
            "median": float(np.median(frq)),
        },
        "bonus_term": {
            "mean": float(bon.mean()),
            "pct_nonzero": float(100.0 * np.mean(bon > 0)),
        },
        "evictions": evictions,
        "pct_evictions_with_any_bonus_active": float(
            100.0 * bonus_active_evictions / max(evictions, 1)
        ),
    }


if __name__ == "__main__":
    gen = MixedPatternGenerator(num_contents=NUM_CONTENTS, seed=SEED)
    requests, _ = gen.generate_mixed_workload(total_requests=TOTAL_REQUESTS)

    print("\n=== workload limits ===")
    limits = workload_limits(requests)
    for k, v in limits.items():
        print(f"  {k}: {v}")

    print("\n=== Belady optimal (cross-check on 20k prefix) ===")
    global current_next
    current_next = {}
    fast_prefix = belady_optimal(requests[:20000], CAPACITY)
    simple_prefix = belady_optimal_simple(requests[:20000], CAPACITY)
    print(f"  fast:   {fast_prefix:.6f}")
    print(f"  simple: {simple_prefix:.6f}")
    print(f"  agree:  {abs(fast_prefix - simple_prefix) < 1e-9}")

    current_next = {}
    opt = belady_optimal(requests, CAPACITY)
    print(f"\n  Belady OPT on full trace: {opt:.4%}")

    print("\n=== score term audit (Balanced weights) ===")
    audit = score_term_audit(requests, CAPACITY)
    print(json.dumps(audit, indent=2))

    payload = {
        "config": {
            "num_contents": NUM_CONTENTS,
            "total_requests": TOTAL_REQUESTS,
            "capacity": CAPACITY,
            "seed": SEED,
        },
        "workload_limits": limits,
        "belady_optimal_hit_rate": opt,
        "belady_crosscheck_20k": {"fast": fast_prefix, "simple": simple_prefix},
        "score_term_audit": audit,
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=1)
    print(f"\nWrote {OUT}")
