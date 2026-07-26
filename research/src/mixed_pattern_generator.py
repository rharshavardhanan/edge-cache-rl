
import numpy as np
from typing import List, Tuple, Dict
from collections import Counter


class MixedPatternGenerator:
    
    def __init__(self, num_contents: int = 10000, seed: int = 42):
        self.num_contents = num_contents
        self.rng = np.random.default_rng(seed)
        
        # Define content categories
        self.steady_popular = list(range(0, 80))  # More steady content
        self.periodic_content = list(range(80, 200))  # More periodic
        self.bursty_content = list(range(200, 350))  # Bursty spikes
        self.one_time_viral = list(range(350, 450))  # One-time spikes (traps)
        self.random_pool = list(range(450, num_contents))  # Long tail
        
        print(f"Mixed Pattern Generator initialized:")
        print(f"  Total content: {num_contents:,}")
        print(f"  Steady popular: {len(self.steady_popular)} items")
        print(f"  Periodic: {len(self.periodic_content)} items")
        print(f"  Bursty: {len(self.bursty_content)} items")
        print(f"  One-time viral: {len(self.one_time_viral)} items")
    
    def generate_mixed_workload(self, total_requests: int = 150000) -> Tuple[List[int], Dict]:
        """
        Generate workload with mixed patterns.
        
        Pattern breakdown:
        - 25% steady popular (learnable baseline)
        - 25% periodic (RL advantage - learnable cycles)
        - 10% bursty (temporary spikes)
        - 10% one-time viral (traps for LFU)
        - 30% random long tail (noise)
        """
        requests = []
        pattern_info = {
            'steady_requests': 0,
            'periodic_requests': 0,
            'bursty_requests': 0,
            'viral_requests': 0,
            'random_requests': 0,
            'burst_events': [],
            'periodic_cycles': []
        }
        
        print(f"\nGenerating mixed pattern workload:")
        print(f"  Total requests: {total_requests:,}")
        

        periodic_cycle_length = 3000  # Shorter cycles for more repetition
        periodic_active_window = 800  # Active for 800 requests per cycle

        burst_schedule = self._generate_burst_schedule(total_requests)
        
        # Track one-time viral events (traps - early in workload)
        viral_schedule = self._generate_viral_schedule(total_requests)
        
        for i in range(total_requests):
            # Check for one-time viral spike (happens early, never repeats)
            if i in viral_schedule:
                viral_item = viral_schedule[i]
                # Large spike: 300 requests
                for _ in range(300):
                    if len(requests) < total_requests:
                        requests.append(viral_item)
                        pattern_info['viral_requests'] += 1
                continue
            

            if i in burst_schedule:
                burst_item = burst_schedule[i]
                # Medium burst: 40-80 requests
                burst_size = self.rng.integers(40, 80)
                for _ in range(burst_size):
                    if len(requests) < total_requests:
                        requests.append(burst_item)
                        pattern_info['bursty_requests'] += 1
                pattern_info['burst_events'].append(i)
                continue
            
            # Check for periodic content (predictable pattern - RL advantage)
            cycle_position = i % periodic_cycle_length
            if cycle_position < periodic_active_window:
                if self.rng.random() < 0.65:  # 65% chance during active window (increased)
                    item = self.rng.choice(self.periodic_content)
                    requests.append(item)
                    pattern_info['periodic_requests'] += 1
                    if cycle_position == 0:
                        pattern_info['periodic_cycles'].append(i)
                    continue
            
            # Regular pattern distribution
            rand = self.rng.random()
            
            if rand < 0.50:  # 50% steady popular (increased)
                item = self.rng.choice(self.steady_popular)
                pattern_info['steady_requests'] += 1
            else:  # 50% random long tail
                item = self.rng.choice(self.random_pool)
                pattern_info['random_requests'] += 1
            
            requests.append(item)
        
        # Trim to exact size
        requests = requests[:total_requests]
        
        print(f"\nPattern Distribution:")
        print(f"  Steady popular: {pattern_info['steady_requests']:,} ({pattern_info['steady_requests']/total_requests*100:.1f}%)")
        print(f"  Periodic: {pattern_info['periodic_requests']:,} ({pattern_info['periodic_requests']/total_requests*100:.1f}%)")
        print(f"  Bursty: {pattern_info['bursty_requests']:,} ({pattern_info['bursty_requests']/total_requests*100:.1f}%)")
        print(f"  One-time viral: {pattern_info['viral_requests']:,} ({pattern_info['viral_requests']/total_requests*100:.1f}%)")
        print(f"  Random: {pattern_info['random_requests']:,} ({pattern_info['random_requests']/total_requests*100:.1f}%)")
        print(f"\nBurst events: {len(pattern_info['burst_events'])}")
        print(f"Periodic cycles: {len(pattern_info['periodic_cycles'])}")
        print(f"One-time viral spikes: {len(viral_schedule)} (early traps for LFU)")
        
        return requests, pattern_info
    
    def _generate_burst_schedule(self, total_requests: int) -> Dict[int, int]:
        """Generate schedule of burst events."""
        schedule = {}
        num_bursts = 30  # 30 burst events throughout
        
        for _ in range(num_bursts):
            # Random time for burst
            burst_time = self.rng.integers(10000, total_requests - 1000)
            burst_item = self.rng.choice(self.bursty_content)
            schedule[burst_time] = burst_item
        
        return schedule
    
    def _generate_viral_schedule(self, total_requests: int) -> Dict[int, int]:
        """Generate one-time viral spikes (traps for LFU)."""
        schedule = {}
        
        # Create 8 large viral spikes in first 25% of workload
        # These will trap LFU into caching dead content
        for i in range(8):
            viral_time = self.rng.integers(3000, int(total_requests * 0.25))
            viral_item = self.one_time_viral[i * 12]  # Different items
            schedule[viral_time] = viral_item
        
        return schedule
    
    def analyze_distribution(self, requests: List[int], top_k: int = 20):
        """Analyze request distribution."""
        counts = Counter(requests)
        total = len(requests)
        
        print(f"\n{'='*70}")
        print("TRAFFIC DISTRIBUTION ANALYSIS")
        print(f"{'='*70}")
        print(f"Total requests: {total:,}")
        print(f"Unique contents accessed: {len(counts):,}")
        
        print(f"\nTop {top_k} most popular content:")
        print(f"{'Rank':<6} {'Content ID':<12} {'Requests':<12} {'% of Total':<12} {'Type'}")
        print("-" * 70)
        
        for rank, (content_id, count) in enumerate(counts.most_common(top_k), 1):
            percentage = (count / total) * 100
            
            # Identify content type
            if content_id in self.steady_popular:
                content_type = "Steady"
            elif content_id in self.periodic_content:
                content_type = "Periodic"
            elif content_id in self.bursty_content:
                content_type = "Bursty"
            elif content_id in self.one_time_viral:
                content_type = "VIRAL-TRAP"
            else:
                content_type = "Random"
            
            print(f"{rank:<6} {content_id:<12} {count:<12,} {percentage:>6.2f}%      {content_type}")


# Testing
if __name__ == "__main__":
    print("Testing Mixed Pattern Generator...")
    print("="*70)
    
    gen = MixedPatternGenerator(num_contents=10000, seed=42)
    requests, pattern_info = gen.generate_mixed_workload(total_requests=150000)
    gen.analyze_distribution(requests, top_k=20)
    
    print("\n✅ Mixed pattern generator tests complete!")
