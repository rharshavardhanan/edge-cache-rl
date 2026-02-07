

import numpy as np
from typing import Dict, Any, Optional
from collections import defaultdict, deque


class AdaptiveRLAgent:
    def __init__(self, 
                 learning_rate: float = 0.15,
                 initial_recency_weight: float = 0.65,
                 initial_frequency_weight: float = 0.35):

        self.name = "Adaptive-RL"
        
        # Adaptive weights (will be learned online)
        self.recency_weight = initial_recency_weight
        self.frequency_weight = initial_frequency_weight
        self.learning_rate = learning_rate
        
        # Trend detection
        self.recent_hits = deque(maxlen=500)  # Shorter window for faster detection
        self.hit_rate_history = []
        self.shift_detected = False
        self.shift_cooldown = 0  # Cooldown after detecting shift
        
        # Performance tracking
        self.total_requests = 0
        self.total_hits = 0
        self.total_misses = 0
        
        # Item statistics for learning
        self.eviction_outcomes = defaultdict(lambda: {'hits': 0, 'misses': 0})
        
        # Adaptive parameters
        self.min_recency_weight = 0.3
        self.max_recency_weight = 0.9
        
        print(f"\nAdaptive RL Agent initialized:")
        print(f"  Learning rate: {self.learning_rate}")
        print(f"  Initial weights: Recency={self.recency_weight:.2f}, Frequency={self.frequency_weight:.2f}")
    
    def compute_score(self, meta: Dict[str, Any], current_time: int) -> float:
        recency = current_time - meta['last_used']
        frequency = meta['frequency']
        
        recency_score = np.exp(-recency / 20.0)  # Very aggressive recency decay
        

        freq_score = np.log1p(frequency)  # log(1 + frequency)
        

        recent_activity_bonus = 0.0
        if recency < 30:
    
            recent_activity_bonus = (frequency / max(recency, 1)) * 2.0
        

        if self.shift_detected:
            recency_score *= 3.0  # Triple recency importance during shifts
            recent_activity_bonus *= 2.0  # Double the trend bonus
        

        combined_score = (
            self.recency_weight * recency_score +
            self.frequency_weight * freq_score +
            recent_activity_bonus
        )
        
        return combined_score
    
    def evict(self, cache: Dict[int, Dict[str, Any]], current_time: int) -> Optional[int]:

        if not cache:
            return None
        
 
        if self.total_requests % 300 == 0 and self.total_requests > 0:
            self._detect_shift()
        

        if self.shift_cooldown > 0:
            self.shift_cooldown -= 1
        

        scores = {}
        for content_id, meta in cache.items():
            scores[content_id] = self.compute_score(meta, current_time)
        

        victim = min(scores.items(), key=lambda x: x[1])[0]
        
        return victim
    
    def update_on_request(self, content_id: int, was_hit: bool):

        self.total_requests += 1
        
        if was_hit:
            self.total_hits += 1
            self.recent_hits.append(1)
        else:
            self.total_misses += 1
            self.recent_hits.append(0)
        
        # Adapt weights based on recent performance
        if self.total_requests % 500 == 0:
            self._adapt_weights()
    
    def _adapt_weights(self):
        if len(self.recent_hits) < 100:
            return
        
        current_hit_rate = sum(self.recent_hits) / len(self.recent_hits)
        self.hit_rate_history.append(current_hit_rate)
        

        if len(self.hit_rate_history) >= 2:
            prev_hit_rate = self.hit_rate_history[-2]
            
            if current_hit_rate < prev_hit_rate * 0.95:  # 5% drop threshold
   
                if self.shift_detected:

                    self.recency_weight = min(
                        self.max_recency_weight,
                        self.recency_weight + self.learning_rate * 2
                    )
                    self.frequency_weight = 1.0 - self.recency_weight
                else:

                    self.frequency_weight = min(
                        0.85,
                        self.frequency_weight + self.learning_rate
                    )
                    self.recency_weight = 1.0 - self.frequency_weight
            elif current_hit_rate > prev_hit_rate * 1.05:  

                pass  
    
    def _detect_shift(self):

        if len(self.recent_hits) < 300:
            return
        

        if self.shift_cooldown > 0:
            return

        recent_window = list(self.recent_hits)[-100:]
        older_window = list(self.recent_hits)[-300:-200]
        
        recent_rate = sum(recent_window) / len(recent_window)
        older_rate = sum(older_window) / len(older_window)
        

        if recent_rate < older_rate * 0.95:  
            if not self.shift_detected:

                self.shift_detected = True
                self.recency_weight = 0.85  # Almost pure recency
                self.frequency_weight = 0.15
                self.shift_cooldown = 1500  # Don't re-detect for 1500 requests
        elif recent_rate > older_rate * 1.02:  # Performance recovering
            if self.shift_detected:
    
                self.shift_detected = False
                self.recency_weight = 0.60
                self.frequency_weight = 0.40
                self.shift_cooldown = 500
    
    def get_stats(self) -> Dict[str, Any]:
        """Return learning statistics."""
        hit_rate = self.total_hits / max(self.total_requests, 1)
        
        return {
            'total_requests': self.total_requests,
            'hit_rate': hit_rate,
            'recency_weight': self.recency_weight,
            'frequency_weight': self.frequency_weight,
            'shift_detected': self.shift_detected
        }
    
    def __str__(self):
        return self.name
    
    def __repr__(self):
        return f"AdaptiveRLAgent(w_rec={self.recency_weight:.2f}, w_freq={self.frequency_weight:.2f})"



if __name__ == "__main__":
    print("Testing Adaptive RL Agent...")
    print("="*70)
    
    agent = AdaptiveRLAgent()
    

    test_cache = {
        100: {'last_used': 90, 'frequency': 5},
        200: {'last_used': 75, 'frequency': 12},
        300: {'last_used': 95, 'frequency': 3}
    }
    
    print("\nItem Scores:")
    for cid, meta in test_cache.items():
        score = agent.compute_score(meta, current_time=100)
        print(f"  Content {cid}: score={score:.4f} (recency={100-meta['last_used']}, freq={meta['frequency']})")
    

    victim = agent.evict(test_cache, current_time=100)
    print(f"\nEviction decision: {victim}")
    print(f"  (Should evict item with lowest score)")
    

    print("\nSimulating requests and adaptation...")
    for i in range(1000):
        was_hit = np.random.random() < 0.3  
        agent.update_on_request(i, was_hit)
    
    stats = agent.get_stats()
    print(f"\nAfter 1000 requests:")
    print(f"  Hit rate: {stats['hit_rate']:.2%}")
    print(f"  Recency weight: {stats['recency_weight']:.3f}")
    print(f"  Frequency weight: {stats['frequency_weight']:.3f}")
    
    print("\n Adaptive RL agent tests complete!")
