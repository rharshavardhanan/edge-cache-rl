
from typing import Dict, Tuple, Any, List


class CacheSimulator:
    
    def __init__(self, 
                 capacity: int, 
                 hit_latency: float = 10.0, 
                 miss_latency: float = 200.0):
        self.capacity = capacity
        self.hit_latency = hit_latency
        self.miss_latency = miss_latency
        
        # Cache storage: {content_id: metadata}
        self.cache: Dict[int, Dict[str, Any]] = {}
        
        # Performance metrics
        self.total_hits = 0
        self.total_misses = 0
        self.current_time = 0
        
        # Detailed history for analysis
        self.request_history: List[Dict[str, Any]] = []
    
    def request(self, content_id: int, eviction_policy) -> Tuple[str, float]:
        self.current_time += 1
        

        if content_id in self.cache:

            self.total_hits += 1
            self._update_metadata(content_id)
            latency = self.hit_latency
            result = 'HIT'
        else:

            self.total_misses += 1
            latency = self.miss_latency
            result = 'MISS'
          #DELETING  
            if len(self.cache) >= self.capacity:
                evict_id = eviction_policy.evict(self.cache, self.current_time)
                if evict_id is not None and evict_id in self.cache:
                    del self.cache[evict_id]
            

            self.cache[content_id] = {
                'last_used': self.current_time,
                'frequency': 1,
                'size': 100  # Default size in KB
            }
        
        self.request_history.append({
            'time': self.current_time,
            'content_id': content_id,
            'result': result,
            'latency': latency,
            'cache_size': len(self.cache)
        })
        

        if hasattr(eviction_policy, 'update_on_request'):
            eviction_policy.update_on_request(content_id, result == 'HIT')
        
        return result, latency
    
    def _update_metadata(self, content_id: int):
       #USED WHEN CACHE HIT
        if content_id in self.cache:
            self.cache[content_id]['last_used'] = self.current_time
            self.cache[content_id]['frequency'] += 1
    
    def get_hit_rate(self) -> float:
        total = self.total_hits + self.total_misses
        if total == 0:
            return 0.0
        return self.total_hits / total
    
    def get_average_latency(self) -> float:
        if not self.request_history:
            return 0.0
        total_latency = sum(req['latency'] for req in self.request_history)
        return total_latency / len(self.request_history)
    
    def reset(self):
        self.cache.clear()
        self.total_hits = 0
        self.total_misses = 0
        self.current_time = 0
        self.request_history.clear()
    
    def get_state_summary(self) -> str:
        return (f"Cache: {len(self.cache)}/{self.capacity} items, "
                f"Hit Rate: {self.get_hit_rate():.2%}, "
                f"Avg Latency: {self.get_average_latency():.1f}ms")


if __name__ == "__main__":
    print("Testing CacheSimulator...")
    
    from policies.lru import LRU
    
    cache = CacheSimulator(capacity=3, hit_latency=10, miss_latency=200)
    policy = LRU()
    

    test_requests = [1, 2, 3, 1, 4, 1, 2]
    
    print("\nSimulating requests:", test_requests)
    print("-" * 50)
    
    for req in test_requests:
        result, latency = cache.request(req, policy)
        print(f"Request {req}: {result:4s} ({latency:5.1f}ms) | "
              f"Cache: {list(cache.cache.keys())}")
    
    print("\n" + cache.get_state_summary())
    print("\n✅ CacheSimulator test complete!")
