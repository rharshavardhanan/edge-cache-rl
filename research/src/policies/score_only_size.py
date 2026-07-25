"""
Score-only, size aware.

The same scoring function the RL agents use, with no learning, divided by the
object's size. Dividing by size turns "how valuable is this object" into "how
valuable is this object per byte it occupies", which is the quantity a
byte-limited cache should actually be ranking on.

    value = wR * exp(-recency / scale) + wF * log1p(frequency)
    score = value / size ** size_exponent

size_exponent lets the trade-off be dialled rather than assumed:
    0.0  ignore size entirely, the slot-based behaviour
    1.0  full value density, strongly favours small objects
    0.5  a compromise

The recency scale is tracked from the cache rather than hard-coded, for the
reason documented in asRL.py: a fixed decay of 20 underflows to zero against
real recency values and silently disables the recency term.
"""

from typing import Any, Dict, Optional

import numpy as np


class ScoreOnlySize:

    def __init__(
        self,
        recency_weight: float = 0.6,
        frequency_weight: float = 0.4,
        size_exponent: float = 1.0,
        decay: Optional[float] = None,
        scale_alpha: float = 0.01,
        initial_scale: float = 200.0,
    ):
        self.recency_weight = float(recency_weight)
        self.frequency_weight = float(frequency_weight)
        self.size_exponent = float(size_exponent)
        self.fixed_decay = decay
        self.scale_alpha = float(scale_alpha)
        self.recency_scale = float(initial_scale)
        self.name = f"Score-only/size^{self.size_exponent:g}"

        self.total_requests = 0
        self.total_hits = 0

    def _scale(self) -> float:
        return self.fixed_decay if self.fixed_decay else self.recency_scale

    def _compute_score(self, meta: Dict[str, Any], current_time: int) -> float:
        recency = current_time - meta["last_used"]
        frequency = meta["frequency"]
        size = max(float(meta.get("size", 1)), 1.0)

        value = (
            self.recency_weight * float(np.exp(-recency / self._scale()))
            + self.frequency_weight * float(np.log1p(frequency))
        )
        if self.size_exponent == 0.0:
            return value
        return value / (size ** self.size_exponent)

    def evict(self, cache: Dict[int, Dict[str, Any]], current_time: int) -> Optional[int]:
        if not cache:
            return None

        if self.fixed_decay is None:
            median_recency = float(
                np.median([current_time - m["last_used"] for m in cache.values()])
            )
            self.recency_scale += self.scale_alpha * (median_recency - self.recency_scale)
            self.recency_scale = max(1.0, self.recency_scale)

        return min(
            cache.items(),
            key=lambda kv: self._compute_score(kv[1], current_time),
        )[0]

    def update_on_request(self, content_id: int, was_hit: bool) -> None:
        self.total_requests += 1
        if was_hit:
            self.total_hits += 1

    def get_stats(self) -> Dict[str, Any]:
        return {
            "total_requests": self.total_requests,
            "hit_rate": self.total_hits / max(self.total_requests, 1),
            "size_exponent": self.size_exponent,
            "recency_scale": self._scale(),
            "learning": "none",
        }

    def __str__(self) -> str:
        return self.name
