"""
GreedyDual-Size.

Cao, P. and Irani, S. (1997). Cost-Aware WWW Proxy Caching Algorithms.
USENIX Symposium on Internet Technologies and Systems.
https://www.usenix.org/conference/usits-97/cost-aware-www-proxy-caching-algorithms

The standard size-aware baseline, and the one this project should have been
compared against the moment objects stopped being the same size. No learning,
no hyperparameters.

Each cached object carries a value H:

    H(p) = L + cost(p) / size(p)

L is an ageing clock. On eviction the minimum H is removed and L is set to that
value, so everything still resident is implicitly aged. On a hit H is recomputed
against the current L, restoring the object's priority.

The choice of cost decides what the policy optimises:

    cost = 1      every object equally valuable, so value per byte is 1/size
                  and small objects are favoured. Targets OBJECT hit rate.
    cost = size   value proportional to bytes, H reduces to L + 1 and the
                  policy behaves like LRU. Targets BYTE hit rate.

Both are included because the two metrics genuinely disagree, and seeing that
disagreement is the whole point of running with real object sizes.
"""

from typing import Any, Dict, Optional, Set


class GreedyDualSize:

    def __init__(self, cost: str = "unit"):
        if cost not in ("unit", "size"):
            raise ValueError("cost must be 'unit' or 'size'")
        self.cost_mode = cost
        self.name = f"GreedyDual-Size({cost})"

        self.L = 0.0
        self.h: Dict[int, float] = {}
        # Objects whose H must be recomputed before the next decision. The
        # policy interface does not hand us the size on a hit, so the refresh
        # is deferred to evict(), where the cache metadata is available. Evict
        # is the only place a decision is made, so H is always current when it
        # matters.
        self._pending: Set[int] = set()

        self.total_requests = 0
        self.total_hits = 0

    def _cost(self, size: float) -> float:
        return 1.0 if self.cost_mode == "unit" else float(size)

    def _refresh(self, content_id: int, size: float) -> None:
        s = max(float(size), 1.0)
        self.h[content_id] = self.L + self._cost(s) / s

    def evict(self, cache: Dict[int, Dict[str, Any]], current_time: int) -> Optional[int]:
        if not cache:
            return None

        for cid, meta in cache.items():
            if cid in self._pending or cid not in self.h:
                self._refresh(cid, meta.get("size", 1))
        self._pending.clear()

        victim = min(cache.keys(), key=lambda c: self.h[c])
        self.L = self.h[victim]
        self.h.pop(victim, None)
        return victim

    def update_on_request(self, content_id: int, was_hit: bool) -> None:
        self.total_requests += 1
        if was_hit:
            self.total_hits += 1
            self._pending.add(content_id)

    def get_stats(self) -> Dict[str, Any]:
        return {
            "total_requests": self.total_requests,
            "hit_rate": self.total_hits / max(self.total_requests, 1),
            "cost_mode": self.cost_mode,
            "L": self.L,
            "tracked_objects": len(self.h),
            "learning": "none",
        }

    def __str__(self) -> str:
        return self.name
