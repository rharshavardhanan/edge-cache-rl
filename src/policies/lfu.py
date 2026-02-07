

from typing import Dict, Any, Optional


class LFU:

    
    def __init__(self):
        """Initialize LFU policy."""
        self.name = "LFU"
    
    def evict(self, cache: Dict[int, Dict[str, Any]], current_time: int) -> Optional[int]:
        
        if not cache:
            return None
        
        # Find item with minimum frequency count
        # This is the item that has been accessed least often
        victim_id = min(cache.items(), 
                       key=lambda item: item[1]['frequency'])[0]
        
        return victim_id
    
    def __str__(self):
        
        return self.name
    
    def __repr__(self):
        
        return f"LFU()"


# Testing code
if __name__ == "__main__":
    print("Testing LFU Policy...")
    print("="*60)
    
    # Create test cache
    test_cache = {
        100: {'last_used': 50, 'frequency': 10},
        200: {'last_used': 75, 'frequency': 2},   # Should be evicted
        300: {'last_used': 25, 'frequency': 15},
        400: {'last_used': 60, 'frequency': 8}
    }
    
    print("\nTest Cache State:")
    print(f"{'Content ID':<12} {'Last Used':<12} {'Frequency':<12}")
    print("-" * 60)
    for cid, meta in sorted(test_cache.items()):
        print(f"{cid:<12} {meta['last_used']:<12} {meta['frequency']:<12}")
    
    # Create LFU policy
    policy = LFU()
    
    # Get eviction decision
    victim = policy.evict(test_cache, current_time=100)
    
    print(f"\nLFU Decision:")
    print(f"  Evicts: Content {victim}")
    print(f"  Reason: Frequency = {test_cache[victim]['frequency']}")
    print(f"          (least frequently accessed)")
    
    # Verify correctness
    expected = 200  # Content 200 has smallest frequency (2)
    if victim == expected:
        print(f"\n✅ Test PASSED: Correctly evicted {victim}")
    else:
        print(f"\n❌ Test FAILED: Expected {expected}, got {victim}")
    
    # Test edge case: empty cache
    empty_cache = {}
    result = policy.evict(empty_cache, current_time=100)
    assert result is None, "Should return None for empty cache"
    print(f"✅ Empty cache test PASSED")
    
    # Demonstrate LFU problem: cache pollution
    print("\n" + "="*60)
    print("Demonstrating LFU Weakness: Cache Pollution")
    print("="*60)
    print("\nScenario: Old viral video vs new trending content")
    
    problem_cache = {
        1000: {'last_used': 10, 'frequency': 1000},  # Old viral video
        2000: {'last_used': 95, 'frequency': 5},     # New trending
        3000: {'last_used': 98, 'frequency': 3}      # Will be evicted!
    }
    
    victim = policy.evict(problem_cache, current_time=100)
    print(f"\nLFU evicts: Content {victim}")
    print(f"  This is recent content (last_used={problem_cache[victim]['last_used']})")
    print(f"  Keeps old viral video that nobody requests anymore!")
    print(f"  This is why LFU struggles with popularity shifts ⚠️")
    
    print("\n All LFU tests complete!")
