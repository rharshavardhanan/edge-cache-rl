"""
Belady's optimal offline policy: evict whatever is needed furthest in the
future. It requires the whole request trace up front, so it cannot be run in
production. It is the ceiling every real policy is measured against.

Without it a hit rate of 44% looks mediocre. On the mixed workload the optimum
is 56.7%, because roughly 40% of the traffic is uniform-random over 9,550 items
against a 125-item cache and is unhittable by construction. 44% is therefore
about 41% of the way from LRU to the best any policy could possibly do.

Belady, L. A. (1966). A study of replacement algorithms for a virtual-storage
computer. IBM Systems Journal 5(2), 78 to 101.
"""

from typing import Dict, List


def belady_hit_rate(requests: List[int], capacity: int) -> float:
    """
    Exact optimal hit rate for this trace and cache size.

    O(n * capacity) worst case from the max() scan, which is fine for the
    150,000 request traces used here.
    """
    n = len(requests)
    if n == 0:
        return 0.0

    # next_use[i] = the next index after i holding the same id, else n.
    next_use = [n] * n
    last_seen: Dict[int, int] = {}
    for i in range(n - 1, -1, -1):
        cid = requests[i]
        next_use[i] = last_seen.get(cid, n)
        last_seen[cid] = i

    cache: Dict[int, int] = {}  # content_id -> next use index
    hits = 0

    for i, cid in enumerate(requests):
        if cid in cache:
            hits += 1
        elif len(cache) >= capacity:
            # Evict whatever is needed furthest away, n meaning never again.
            victim = max(cache, key=lambda c: cache[c])
            del cache[victim]
        cache[cid] = next_use[i]

    return hits / n


def headroom_captured(policy_hit_rate: float, baseline_hit_rate: float,
                      optimal_hit_rate: float) -> float:
    """
    Fraction of the achievable gap a policy actually closed, as a percentage.
    0 means no better than the baseline, 100 means it matched the optimum.
    """
    span = optimal_hit_rate - baseline_hit_rate
    if span <= 0:
        return 0.0
    return 100.0 * (policy_hit_rate - baseline_hit_rate) / span
