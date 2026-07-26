"""
Byte-capacity cache simulator.

The original CacheSimulator counts slots: the cache holds N items and one
eviction makes room for one admission. Real caches hold bytes. That changes the
problem in two ways the slot model cannot express:

  1. Admitting one large object may require evicting many small ones, so
     eviction is a loop, not a single choice.
  2. There are now two different things to be good at. Object hit rate is what
     the user feels per request. Byte hit rate is what the origin bill and the
     WAN link feel. A policy can win one and lose the other, and the policy that
     maximises object hit rate is usually the one that hoards small objects.

The original CacheSimulator is left untouched so every earlier result stays
reproducible. This is a separate class.
"""

from typing import Any, Callable, Dict, List, Optional, Tuple


class ByteCacheSimulator:

    def __init__(
        self,
        capacity_bytes: int,
        size_of: Callable[[int], int],
        hit_latency: float = 10.0,
        miss_latency: float = 200.0,
        max_evictions_per_miss: int = 100_000,
    ):
        self.capacity_bytes = int(capacity_bytes)
        self.size_of = size_of
        self.hit_latency = float(hit_latency)
        self.miss_latency = float(miss_latency)
        self.max_evictions_per_miss = int(max_evictions_per_miss)

        self.cache: Dict[int, Dict[str, Any]] = {}
        self.used_bytes = 0

        self.total_hits = 0
        self.total_misses = 0
        self.hit_bytes = 0
        self.miss_bytes = 0
        self.current_time = 0

        self.evictions = 0
        self.admissions = 0
        self.skipped_admissions = 0

        self.request_history: List[Dict[str, Any]] = []

    def request(self, content_id: int, eviction_policy) -> Tuple[str, float]:
        self.current_time += 1
        size = int(self.size_of(content_id))

        if content_id in self.cache:
            self.total_hits += 1
            self.hit_bytes += size
            meta = self.cache[content_id]
            meta["last_used"] = self.current_time
            meta["frequency"] += 1
            latency = self.hit_latency
            result = "HIT"
        else:
            self.total_misses += 1
            self.miss_bytes += size
            latency = self.miss_latency
            result = "MISS"

            # An object larger than the whole cache can never be stored. Real
            # caches refuse these rather than flushing everything for them.
            if size > self.capacity_bytes:
                self.skipped_admissions += 1
            else:
                evicted = 0
                while (
                    self.used_bytes + size > self.capacity_bytes
                    and self.cache
                    and evicted < self.max_evictions_per_miss
                ):
                    victim = eviction_policy.evict(self.cache, self.current_time)
                    if victim is None or victim not in self.cache:
                        break
                    self.used_bytes -= self.cache[victim]["size"]
                    del self.cache[victim]
                    evicted += 1
                    self.evictions += 1

                if self.used_bytes + size <= self.capacity_bytes:
                    self.cache[content_id] = {
                        "last_used": self.current_time,
                        "frequency": 1,
                        "size": size,
                    }
                    self.used_bytes += size
                    self.admissions += 1
                else:
                    self.skipped_admissions += 1

        self.request_history.append(
            {
                "time": self.current_time,
                "content_id": content_id,
                "result": result,
                "latency": latency,
                "bytes": size,
                "used_bytes": self.used_bytes,
            }
        )

        if hasattr(eviction_policy, "update_on_request"):
            eviction_policy.update_on_request(content_id, result == "HIT")

        return result, latency

    # ---------------------------------------------------------------- metrics

    def get_hit_rate(self) -> float:
        """Object hit rate: the fraction of requests served from cache."""
        total = self.total_hits + self.total_misses
        return self.total_hits / total if total else 0.0

    def get_byte_hit_rate(self) -> float:
        """
        Byte hit rate: the fraction of requested bytes served from cache.
        This is the number that maps to origin egress and WAN cost.
        """
        total = self.hit_bytes + self.miss_bytes
        return self.hit_bytes / total if total else 0.0

    def get_average_latency(self) -> float:
        if not self.request_history:
            return 0.0
        return sum(r["latency"] for r in self.request_history) / len(
            self.request_history
        )

    def get_stats(self) -> Dict[str, Any]:
        return {
            "object_hit_rate": self.get_hit_rate(),
            "byte_hit_rate": self.get_byte_hit_rate(),
            "average_latency_ms": self.get_average_latency(),
            "requests": self.total_hits + self.total_misses,
            "evictions": self.evictions,
            "admissions": self.admissions,
            "skipped_admissions": self.skipped_admissions,
            "objects_resident": len(self.cache),
            "used_bytes": self.used_bytes,
            "capacity_bytes": self.capacity_bytes,
            "fill": self.used_bytes / self.capacity_bytes if self.capacity_bytes else 0.0,
            "evictions_per_miss": self.evictions / max(self.total_misses, 1),
        }

    def reset(self) -> None:
        self.cache.clear()
        self.used_bytes = 0
        self.total_hits = 0
        self.total_misses = 0
        self.hit_bytes = 0
        self.miss_bytes = 0
        self.current_time = 0
        self.evictions = 0
        self.admissions = 0
        self.skipped_admissions = 0
        self.request_history.clear()
