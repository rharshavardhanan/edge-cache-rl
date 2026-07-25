"""
Score-only: the same scoring function, with no learning of any kind.

This is the control the project was missing. Every RL policy here scores items
with a weighted blend of recency and frequency. If a fixed blend does just as
well, the learning is not what is producing the result, and any claim about RL
has to be measured against this rather than against LRU and LFU.

On the mixed workload it wins on both seeds (47.2% and 47.0% at decay 1000),
which is the single most important number in the project.
"""

from typing import Any, Dict, Optional

import numpy as np


class ScoreOnly:

    def __init__(
        self,
        recency_weight: float = 0.6,
        frequency_weight: float = 0.4,
        decay: Optional[float] = None,
        use_bonus: bool = False,
        scale_alpha: float = 0.01,
        initial_scale: float = 200.0,
    ):
        """
        decay:
            None   track the median recency the cache shows (no magic constant)
            float  fixed decay. 1000 is the best value found on this workload,
                   but it was tuned on the same workload it is reported on, so
                   it is the overfitted option.
        use_bonus:
            the (frequency / recency) * 2 bonus from the RL agents. Off by
            default because the ablation showed it costs 0.5 pp once the
            recency term works.
        """
        self.name = "Score-only"
        self.recency_weight = float(recency_weight)
        self.frequency_weight = float(frequency_weight)
        self.fixed_decay = decay
        self.use_bonus = bool(use_bonus)
        self.scale_alpha = float(scale_alpha)
        self.recency_scale = float(initial_scale)

        self.total_requests = 0
        self.total_hits = 0

    def _scale(self) -> float:
        return self.fixed_decay if self.fixed_decay else self.recency_scale

    def _compute_score(self, meta: Dict[str, Any], current_time: int) -> float:
        recency = current_time - meta["last_used"]
        frequency = meta["frequency"]
        score = (
            self.recency_weight * float(np.exp(-recency / self._scale()))
            + self.frequency_weight * float(np.log1p(frequency))
        )
        if self.use_bonus and recency < 30:
            score += (frequency / max(recency, 1)) * 2.0
        return score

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
            "recency_weight": self.recency_weight,
            "frequency_weight": self.frequency_weight,
            "recency_scale": self._scale(),
            "learning": "none",
        }

    def __str__(self) -> str:
        return self.name
