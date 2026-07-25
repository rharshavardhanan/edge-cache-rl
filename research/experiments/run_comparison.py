#!/usr/bin/env python3
"""
Main Experiment Script - Edge Cache RL vs Classical Baselines

Author: Edge Cache RL Project
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'src'))

from traffic_generator import TrafficGenerator
from evaluator import Evaluator
from visualizer import Visualizer
from policies.lru import LRU
from policies.lfu import LFU
from policies.rl_agent import QLearningAgent
from policies.improved_rl_agent import ImprovedRLAgent
from policies.adaptive_rl_agent import AdaptiveRLAgent


def main():
    print("="*70)
    print(" EDGE CACHE REPLACEMENT: RL vs CLASSICAL BASELINES")
    print("="*70)
    
    # Configuration
    NUM_CONTENTS = 10000
    REQUESTS_PER_PHASE = 50000
    NUM_PHASES = 2
    ZIPF_ALPHA = 1.1
    CACHE_CAPACITY = 200  # Increased for better hit rates
    WINDOW_SIZE = 1000
    
    print(f"\nConfiguration:")
    print(f"  Content items: {NUM_CONTENTS:,}")
    print(f"  Requests/phase: {REQUESTS_PER_PHASE:,}")
    print(f"  Cache capacity: {CACHE_CAPACITY}")
    
    # Generate Traffic
    print(f"\n{'='*70}")
    print("GENERATING TRAFFIC")
    print(f"{'='*70}")
    
    traffic_gen = TrafficGenerator(num_contents=NUM_CONTENTS, alpha=ZIPF_ALPHA)
    requests = traffic_gen.generate_with_shift(REQUESTS_PER_PHASE, NUM_PHASES)
    traffic_gen.analyze_distribution(requests, top_k=10)
    
    shift_point = REQUESTS_PER_PHASE
    
    # Initialize Policies
    print(f"\n{'='*70}")
    print("INITIALIZING POLICIES")
    print(f"{'='*70}")
    
    policies = [
        LRU(), 
        LFU(), 
        AdaptiveRLAgent(learning_rate=0.08, initial_recency_weight=0.4, initial_frequency_weight=0.6)
    ]
    print(f"\nPolicies: {[p.name for p in policies]}")
    
    # Run Experiments
    print(f"\n{'='*70}")
    print("RUNNING EXPERIMENTS")
    print(f"{'='*70}")
    
    evaluator = Evaluator(cache_capacity=CACHE_CAPACITY)
    results = evaluator.compare_policies(policies, requests, WINDOW_SIZE)
    
    # Analyze Shift
    evaluator.analyze_phase_shift(results, shift_point, WINDOW_SIZE)
    
    # Generate Plots
    visualizer = Visualizer(output_dir='../results')
    visualizer.generate_all_plots(results, requests, shift_point, WINDOW_SIZE)
    
    print(f"\n{'='*70}")
    print(" 🎉 EXPERIMENT COMPLETE!")
    print(f"{'='*70}")
    print(f"\nResults saved to: ../results/\n")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
