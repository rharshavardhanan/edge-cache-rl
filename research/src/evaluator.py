

import sys
import numpy as np
from typing import List, Dict, Any
from tqdm import tqdm

# Import from same directory
from cache_simulator import CacheSimulator


class Evaluator:
    
    def __init__(self, cache_capacity: int = 100):
        self.cache_capacity = cache_capacity
    
    def evaluate_policy(self, policy, requests: List[int], window_size: int = 1000, enable_learning: bool = False) -> Dict[str, Any]:

        cache = CacheSimulator(self.cache_capacity)
        
        hit_rate_history = []
        latency_history = []
        
        prev_state, prev_action = None, None
        
        print(f"\nEvaluating {policy.name}...")
        
        for i, content_id in enumerate(tqdm(requests, desc=policy.name)):
            if enable_learning and hasattr(policy, 'get_state'):
                current_state = policy.get_state(cache.cache, cache.current_time)
            
            result, latency = cache.request(content_id, policy)
            
            if enable_learning and hasattr(policy, 'update'):
                if prev_state is not None and prev_action is not None:
                    reward = -latency
                    policy.update(prev_state, prev_action, reward, current_state, cache.cache)
                prev_state, prev_action = current_state, content_id
            
            if (i + 1) % window_size == 0:
                hit_rate_history.append(cache.get_hit_rate())
                latency_history.append(cache.get_average_latency())
        
        results = {
            'policy_name': policy.name,
            'total_requests': len(requests),
            'total_hits': cache.total_hits,
            'total_misses': cache.total_misses,
            'final_hit_rate': cache.get_hit_rate(),
            'average_latency': cache.get_average_latency(),
            'hit_rate_history': hit_rate_history,
            'latency_history': latency_history
        }
        
        if hasattr(policy, 'get_stats'):
            results['rl_stats'] = policy.get_stats()
        
        print(f"  Final Hit Rate: {results['final_hit_rate']:.2%}")
        print(f"  Avg Latency: {results['average_latency']:.1f}ms")
        
        return results
    
    def compare_policies(self, policies: List, requests: List[int], window_size: int = 1000) -> Dict[str, Any]:
        """Compare multiple policies."""
        results = {}
        
        for policy in policies:
            enable_learning = hasattr(policy, 'update')
            policy_results = self.evaluate_policy(policy, requests, window_size, enable_learning)
            results[policy.name] = policy_results
        
        print(f"\n{'='*60}")
        print("PERFORMANCE COMPARISON")
        print(f"{'='*60}")
        print(f"{'Policy':<15} {'Hit Rate':<12} {'Avg Latency':<15}")
        print("-" * 60)
        
        for name, res in results.items():
            print(f"{name:<15} {res['final_hit_rate']:>10.2%}  {res['average_latency']:>12.1f}ms")
        
        return results
    
    def analyze_phase_shift(self, results: Dict, shift_point: int, window_size: int = 1000) -> Dict:
        """Analyze adaptation to popularity shift."""
        shift_window = shift_point // window_size
        analysis = {}
        
        print(f"\n{'='*60}")
        print(f"POPULARITY SHIFT ANALYSIS (shift at request {shift_point})")
        print(f"{'='*60}")
        
        for policy_name, res in results.items():
            hit_rates = res['hit_rate_history']
            
            if len(hit_rates) < shift_window + 5:
                continue
            
            pre_shift = np.mean(hit_rates[max(0, shift_window-5):shift_window])
            post_shift = np.mean(hit_rates[shift_window:shift_window+5])
            recovery = np.mean(hit_rates[shift_window+10:min(len(hit_rates), shift_window+15)])
            
            drop = (pre_shift - post_shift) / pre_shift if pre_shift > 0 else 0
            recovery_rate = (recovery - post_shift) / pre_shift if pre_shift > 0 else 0
            
            analysis[policy_name] = {
                'pre_shift_hit_rate': pre_shift,
                'post_shift_hit_rate': post_shift,
                'recovery_hit_rate': recovery,
                'performance_drop': drop,
                'recovery_speed': recovery_rate
            }
            
            print(f"\n{policy_name}:")
            print(f"  Before shift: {pre_shift:.2%}")
            print(f"  After shift:  {post_shift:.2%}")
            print(f"  After recovery: {recovery:.2%}")
            print(f"  Performance drop: {drop:.1%}")
            print(f"  Recovery speed: {recovery_rate:.2%}")
        
        return analysis
