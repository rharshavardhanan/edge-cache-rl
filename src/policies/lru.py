

from typing import Dict, Any, Optional


class LRU:

    
    def __init__(self):
        """Initialize LRU policy."""
        self.name = "LRU"
    
    def evict(self, cache: Dict[int, Dict[str, Any]], current_time: int) -> Optional[int]:

        if not cache:
            return None
        
        # Find item with minimum last_used time
        # This is the item that was accessed longest ago
        victim_id = min(cache.items(), 
                       key=lambda item: item[1]['last_used'])[0]
        
        return victim_id
    
    def __str__(self):
        """String representation for logging."""
        return self.name
    
    def __repr__(self):
        """Detailed representation for debugging."""
        return f"LRU()"


# Testing code
if __name__ == "__main__":
    print("Testing LRU Policy...")
    print("="*60)
    
    # Create test cache
    test_cache = {
        100: {'last_used': 50, 'frequency': 10},
        200: {'last_used': 75, 'frequency': 5},
        300: {'last_used': 25, 'frequency': 15},  # Should be evicted
        400: {'last_used': 60, 'frequency': 8}
    }
    
    print("\nTest Cache State:")
    print(f"{'Content ID':<12} {'Last Used':<12} {'Frequency'}")
    print("-" * 60)
    for cid, meta in sorted(test_cache.items()):
        print(f"{cid:<12} {meta['last_used']:<12} {meta['frequency']}")
    
    # Create LRU policy
    policy = LRU()
    
    # Get eviction decision
    victim = policy.evict(test_cache, current_time=100)
    
    print(f"\nLRU Decision:")
    print(f"  Evicts: Content {victim}")
    print(f"  Reason: Last used at time {test_cache[victim]['last_used']}")
    print(f"          (oldest access)")
    
    # Verify correctness
    expected = 300  # Content 300 has smallest last_used (25)
    if victim == expected:
        print(f"\n Test PASSED: Correctly evicted {victim}")
    else:
        print(f"\n Test FAILED: Expected {expected}, got {victim}")
    
    # Test edge case: empty cache
    empty_cache = {}
    result = policy.evict(empty_cache, current_time=100)
    assert result is None, "Should return None for empty cache"
    print(f" Empty cache test PASSED")
    
    print("\n All LRU tests complete!")
