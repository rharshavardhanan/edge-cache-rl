from __future__ import annotations

import random
from collections import defaultdict, deque
from dataclasses import dataclass
from typing import Any, Dict, Optional, Tuple

import numpy as np


@dataclass(frozen=True)
class Action:
    name: str
    recency_weight: float
    frequency_weight: float


class ActionSpaceRL:

    def __init__(
        self,
        learning_rate: float = 0.2,
        discount: float = 0.0,
        epsilon: float = 0.15,
        decision_interval: int = 200,
        hit_window: int = 400,
        seed: int = 0,
    ):
        self.name = "AS-RL"

        self.lr = float(learning_rate)
        self.gamma = float(discount)
        self.epsilon = float(epsilon)
        self.decision_interval = int(decision_interval)

        self.rng = random.Random(seed)

        # Recency scale for the exp() decay below.
        #
        # This used to be hard-coded to 20. The median recency of a cached item
        # on the mixed workload is about 492, so exp(-492/20) is roughly 1e-11:
        # the recency term underflowed to zero for ~61% of cached items and the
        # weight multiplying it did nothing. That is why all three actions
        # scored within 0.44 pp of each other.
        #
        # Tracking the median recency the cache actually shows keeps the term
        # informative without hard-coding a constant tuned to one workload.
        # See research/experiments/ablation.py and diagnose.py.
        self.recency_scale = 200.0
        self.scale_alpha = 0.01

        self.actions = [
            Action("RecencyHeavy", 0.85, 0.15),
            Action("Balanced", 0.60, 0.40),
            Action("FrequencyHeavy", 0.40, 0.60),
        ]
        self.action_idx = 1  # start Balanced


        self.total_requests = 0
        self.total_hits = 0
        self.total_misses = 0
        self.recent_hits = deque(maxlen=int(hit_window))  # 1 for hit, 0 for miss


        self.q: Dict[Tuple[int, int], np.ndarray] = defaultdict(
            lambda: np.zeros(len(self.actions), dtype=np.float64)
        )
        self._prev_state: Optional[Tuple[int, int]] = None
        self._prev_action: Optional[int] = None

    # ---------- Scoring + eviction ----------
    def _compute_score(self, meta: Dict[str, Any], current_time: int, action: Action) -> float:
        recency = current_time - meta["last_used"]
        frequency = meta["frequency"]

        recency_score = np.exp(-recency / self.recency_scale)
        freq_score = np.log1p(frequency)

        # Simple "trend" bonus: boost recently active items.
        bonus = 0.0
        if recency < 30:
            bonus = (frequency / max(recency, 1)) * 2.0

        return action.recency_weight * recency_score + action.frequency_weight * freq_score + bonus

    def _track_recency_scale(self, cache: Dict[int, Dict[str, Any]], current_time: int) -> None:
        """Follow the median recency the cache actually shows."""
        if not cache:
            return
        median_recency = float(
            np.median([current_time - m["last_used"] for m in cache.values()])
        )
        self.recency_scale += self.scale_alpha * (median_recency - self.recency_scale)
        self.recency_scale = max(1.0, self.recency_scale)

    def evict(self, cache: Dict[int, Dict[str, Any]], current_time: int) -> Optional[int]:
        if not cache:
            return None

        self._track_recency_scale(cache, current_time)
        action = self.actions[self.action_idx]
        victim = min(
            cache.items(),
            key=lambda kv: self._compute_score(kv[1], current_time, action),
        )[0]
        return victim

    # ---------- State, action selection, learning ----------
    def _hit_rate(self, xs) -> float:
        return float(sum(xs)) / float(len(xs)) if xs else 0.0

    def _get_state(self) -> Tuple[int, int]:
        """
        Very small state:
          - hit_rate_bucket: {0..4} based on recent hit rate
          - trend: {-1, 0, +1} encoded as {0,1,2} comparing recent vs older windows
        """
        if len(self.recent_hits) < 80:
            return (2, 1)  # unknown-ish: medium bucket, flat trend

        xs = list(self.recent_hits)
        recent = xs[-80:]
        older = xs[-160:-80] if len(xs) >= 160 else xs[:80]

        r_recent = self._hit_rate(recent)
        r_older = self._hit_rate(older)

        hit_rate_bucket = min(4, max(0, int(r_recent * 5)))

        if r_recent < r_older * 0.95:
            trend = 0  # down
        elif r_recent > r_older * 1.05:
            trend = 2  # up
        else:
            trend = 1  # flat

        return (hit_rate_bucket, trend)

    def _choose_action(self, state: Tuple[int, int]) -> int:
        if self.rng.random() < self.epsilon:
            return self.rng.randrange(len(self.actions))
        qvals = self.q[state]
        return int(np.argmax(qvals))

    def _update_q(self, prev_state: Tuple[int, int], prev_action: int, reward: float, next_state: Tuple[int, int]) -> None:
        q_prev = self.q[prev_state][prev_action]
        td_target = reward
        if self.gamma > 0:
            td_target += self.gamma * float(np.max(self.q[next_state]))
        self.q[prev_state][prev_action] = q_prev + self.lr * (td_target - q_prev)

    def update_on_request(self, content_id: int, was_hit: bool):
        # Observe reward proxy: +1 for hit, 0 for miss (simple, explainable).
        reward = 1.0 if was_hit else 0.0

        self.total_requests += 1
        if was_hit:
            self.total_hits += 1
            self.recent_hits.append(1)
        else:
            self.total_misses += 1
            self.recent_hits.append(0)

        state = self._get_state()

        # Q-update for previous (state, action) from the reward we just observed.
        if self._prev_state is not None and self._prev_action is not None:
            self._update_q(self._prev_state, self._prev_action, reward, state)

        # Periodically pick a new weight mode (small discrete action).
        if self.total_requests % self.decision_interval == 0:
            a = self._choose_action(state)
            self.action_idx = a
            self._prev_state = state
            self._prev_action = a

    # ---------- Stats ----------
    def get_stats(self) -> Dict[str, Any]:
        hit_rate = self.total_hits / max(self.total_requests, 1)
        action = self.actions[self.action_idx]
        return {
            "total_requests": self.total_requests,
            "hit_rate": hit_rate,
            "current_action": action.name,
            "recency_weight": action.recency_weight,
            "frequency_weight": action.frequency_weight,
            "epsilon": self.epsilon,
            "learning_rate": self.lr,
            "decision_interval": self.decision_interval,
            "q_states": len(self.q),
        }

    def __str__(self) -> str:
        return self.name

    def __repr__(self) -> str:
        a = self.actions[self.action_idx]
        return f"ActionSpaceRL(action={a.name}, wR={a.recency_weight:.2f}, wF={a.frequency_weight:.2f})"

