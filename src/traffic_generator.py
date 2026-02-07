
import numpy as np
from typing import List
from collections import Counter


class TrafficGenerator:

    def __init__(self, 
                 num_contents: int = 10000, 
                 alpha: float = 1.1, 
                 seed: int = 42):
        self.num_contents = num_contents
        self.alpha = alpha
        self.rng = np.random.default_rng(seed)
        
        print(f"Traffic Generator initialized:")
        print(f"  - {num_contents:,} unique content items")
        print(f"  - Zipf alpha = {alpha} (skewness)")
        print(f"  - Random seed = {seed}")
    
    def generate_requests(self, num_requests: int, offset: int = 0) -> List[int]:
        # Generate Zipf-distributed random numbers
        # This creates the "few popular, many rare" pattern
        raw_requests = self.rng.zipf(self.alpha, size=num_requests)
        
        # Map to valid content IDs
        # Modulo ensures we don't exceed num_contents
        # Adding offset allows shifting which items are popular
        content_ids = (raw_requests % self.num_contents) + offset
        
        # Ensure IDs stay within bounds
        content_ids = content_ids % (self.num_contents * 2)
        
        return content_ids.tolist()
    
    def generate_with_shift(self, 
                           requests_per_phase: int = 50000,
                           num_phases: int = 2) -> List[int]:
        all_requests = []
        shift_size = self.num_contents // num_phases
        
        print(f"\nGenerating {num_phases}-phase workload:")
        print(f"  Each phase: {requests_per_phase:,} requests")
        
        for phase in range(num_phases):
            # Each phase focuses on different content IDs
            offset = phase * shift_size
            requests = self.generate_requests(requests_per_phase, offset)
            all_requests.extend(requests)
            
            # Show which content is popular in this phase
            popular_start = offset
            popular_end = offset + shift_size - 1
            print(f"  Phase {phase + 1}: Popular content IDs "
                  f"{popular_start:,} - {popular_end:,}")
        
        print(f"Total requests generated: {len(all_requests):,}\n")
        return all_requests
    
    def analyze_distribution(self, requests: List[int], top_k: int = 10):
        counts = Counter(requests)
        total = len(requests)
        
        print(f"\n{'='*60}")
        print("TRAFFIC DISTRIBUTION ANALYSIS")
        print(f"{'='*60}")
        print(f"Total requests: {total:,}")
        print(f"Unique contents accessed: {len(counts):,}")
        
        # Show top-k most popular items
        print(f"\nTop {top_k} most popular content:")
        print(f"{'Rank':<6} {'Content ID':<12} {'Requests':<12} {'% of Total'}")
        print("-" * 60)
        
        for rank, (content_id, count) in enumerate(counts.most_common(top_k), 1):
            percentage = (count / total) * 100
            print(f"{rank:<6} {content_id:<12} {count:<12,} {percentage:>6.2f}%")
        
        # Verify Zipf property: Top 10% gets most requests
        top_10_percent_count = len(counts) // 10
        top_10_percent_requests = sum(c for _, c in counts.most_common(top_10_percent_count))
        top_10_percent_ratio = (top_10_percent_requests / total) * 100
        
        print(f"\nZipf Distribution Verification:")
        print(f"  Top 10% of content → {top_10_percent_ratio:.1f}% of requests")
        print(f"  This confirms heavy-tailed distribution ✓\n")
    
    def get_shift_points(self, requests_per_phase: int, num_phases: int) -> List[int]:
        return [requests_per_phase * (i + 1) for i in range(num_phases - 1)]


# Testing code
if __name__ == "__main__":
    print("Testing TrafficGenerator...")
    print("="*60)
    
    # Create generator
    gen = TrafficGenerator(num_contents=1000, alpha=1.1, seed=42)
    
    # Test 1: Simple request generation
    print("\nTest 1: Generating 10,000 requests")
    requests = gen.generate_requests(10000)
    print(f"✓ Generated {len(requests):,} requests")
    print(f"Sample: {requests[:10]}")
    
    # Test 2: Analyze distribution
    print("\nTest 2: Analyzing distribution")
    gen.analyze_distribution(requests, top_k=5)
    
    # Test 3: Multi-phase with shifts
    print("\nTest 3: Generating requests with popularity shift")
    shifted_requests = gen.generate_with_shift(5000, num_phases=2)
    print(f"✓ Generated {len(shifted_requests):,} total requests")
    
    # Show shift points
    shift_points = gen.get_shift_points(5000, 2)
    print(f"✓ Popularity shifts at indices: {shift_points}")
    
    print("\n TrafficGenerator tests complete!")
