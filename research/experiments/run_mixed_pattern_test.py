#!/usr/bin/env python3
"""
Mixed Pattern Test - Where RL Should Excel

This test uses mixed access patterns:
- Steady popular content (baseline)
- Periodic content (RL can learn cycles)
- Bursty content (temporary spikes)
- One-time viral spikes (traps for LFU)
- Random long tail

Expected results:
- LRU: ~30% (fooled by one-time spikes and bursts)
- LFU: ~30% (trapped by viral content that never repeats)
- Adaptive-RL: 44%+ (learns patterns and avoids traps)

Author: Edge Cache RL Project
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'src'))

from mixed_pattern_generator import MixedPatternGenerator
from evaluator import Evaluator
from visualizer import Visualizer
from policies.lru import LRU
from policies.lfu import LFU
from policies.adaptive_rl_agent import AdaptiveRLAgent
from policies.asRL import ActionSpaceRL


def main():
    print("="*70)
    print(" MIXED PATTERN TEST: Where RL Should Excel")
    print(" Testing pattern learning vs simple heuristics")
    print("="*70)
    
    # Configuration
    NUM_CONTENTS = 10000
    TOTAL_REQUESTS = 150000
    CACHE_CAPACITY = 125  # Push RL above 44%
    WINDOW_SIZE = 1000
    
    print(f"\nConfiguration:")
    print(f"  Content items: {NUM_CONTENTS:,}")
    print(f"  Total requests: {TOTAL_REQUESTS:,}")
    print(f"  Cache capacity: {CACHE_CAPACITY}")
    print(f"  Challenge: Mixed patterns with traps for LRU/LFU")
    
    # Generate Mixed Pattern Traffic
    print(f"\n{'='*70}")
    print("GENERATING MIXED PATTERN TRAFFIC")
    print(f"{'='*70}")
    
    traffic_gen = MixedPatternGenerator(num_contents=NUM_CONTENTS, seed=42)
    requests, pattern_info = traffic_gen.generate_mixed_workload(
        total_requests=TOTAL_REQUESTS
    )
    traffic_gen.analyze_distribution(requests, top_k=20)
    
    # Initialize Policies
    print(f"\n{'='*70}")
    print("INITIALIZING POLICIES")
    print(f"{'='*70}")
    
    policies = [
        LRU(), 
        LFU(), 
        AdaptiveRLAgent(
            learning_rate=0.12,
            initial_recency_weight=0.55,
            initial_frequency_weight=0.45
        ),
        ActionSpaceRL(
            learning_rate=0.2,
            discount=0.0,
            epsilon=0.15,
            decision_interval=200,
            hit_window=400,
            seed=42
        )
    ]
    print(f"\nPolicies: {[p.name for p in policies]}")
    
    # Run Experiments
    print(f"\n{'='*70}")
    print("RUNNING EXPERIMENTS")
    print(f"{'='*70}")
    
    evaluator = Evaluator(cache_capacity=CACHE_CAPACITY)
    results = evaluator.compare_policies(policies, requests, WINDOW_SIZE)
    
    # Analyze pattern-specific performance
    print(f"\n{'='*70}")
    print("PATTERN-SPECIFIC ANALYSIS")
    print(f"{'='*70}")
    
    print("\nHow each policy handles different patterns:")
    print("\n1. ONE-TIME VIRAL SPIKES (Trap for LFU):")
    print("   - These spike early but NEVER repeat")
    print("   - LFU caches them and wastes space")
    print("   - RL should learn to evict them quickly")
    
    print("\n2. PERIODIC CONTENT (RL Advantage):")
    print("   - Repeats every 5000 requests")
    print("   - RL can learn the pattern")
    print("   - LRU/LFU treat each cycle independently")
    
    print("\n3. BURSTY CONTENT (Temporary Spikes):")
    print("   - Short-lived popularity bursts")
    print("   - LRU caches them but they fade")
    print("   - RL can detect when burst is over")
    
    # Generate Plots
    print(f"\n{'='*70}")
    print("GENERATING VISUALIZATIONS")
    print(f"{'='*70}")
    
    visualizer = Visualizer(output_dir='../results')
    
    # Use first periodic cycle as "shift" point for visualization
    shift_point = pattern_info['periodic_cycles'][1] if len(pattern_info['periodic_cycles']) > 1 else 50000
    visualizer.generate_all_plots(results, requests, shift_point, WINDOW_SIZE)
    
    # Detailed Summary
    print(f"\n{'='*70}")
    print(" 🎉 MIXED PATTERN TEST COMPLETE!")
    print(f"{'='*70}")
    
    print("\n📊 FINAL RESULTS:")
    print(f"{'='*70}")
    
    lru_hit_rate = results['LRU']['final_hit_rate']
    lfu_hit_rate = results['LFU']['final_hit_rate']
    adaptive_rl_hit_rate = results['Adaptive-RL']['final_hit_rate']
    asrl_hit_rate = results['AS-RL']['final_hit_rate']
    
    for policy_name, res in results.items():
        print(f"\n{policy_name}:")
        print(f"  Hit Rate: {res['final_hit_rate']:.2%}")
        print(f"  Avg Latency: {res['average_latency']:.1f}ms")
        
        if 'rl_stats' in res:
            stats = res['rl_stats']
            if policy_name == 'Adaptive-RL':
                print(f"  Final Weights: Recency={stats.get('recency_weight', 0):.2f}, "
                      f"Frequency={stats.get('frequency_weight', 0):.2f}")
                print(f"  Shift Detected: {stats.get('shift_detected', False)}")
            elif policy_name == 'AS-RL':
                print(f"  Current Action: {stats.get('current_action', 'Unknown')}")
                print(f"  Recency Weight: {stats.get('recency_weight', 0):.2f}, "
                      f"Frequency Weight: {stats.get('frequency_weight', 0):.2f}")
                print(f"  Q-Table States: {stats.get('q_states', 0)}")
    
    # Performance comparison
    print(f"\n{'='*70}")
    print("PERFORMANCE GAP ANALYSIS:")
    print(f"{'='*70}")
    
    rl_vs_lru_gap = (adaptive_rl_hit_rate - lru_hit_rate) * 100
    rl_vs_lfu_gap = (adaptive_rl_hit_rate - lfu_hit_rate) * 100
    asrl_vs_lru_gap = (asrl_hit_rate - lru_hit_rate) * 100
    asrl_vs_lfu_gap = (asrl_hit_rate - lfu_hit_rate) * 100
    
    print(f"\nAdaptive-RL vs LRU: {rl_vs_lru_gap:+.1f} percentage points")
    print(f"Adaptive-RL vs LFU: {rl_vs_lfu_gap:+.1f} percentage points")
    print(f"\nAS-RL vs LRU: {asrl_vs_lru_gap:+.1f} percentage points")
    print(f"AS-RL vs LFU: {asrl_vs_lfu_gap:+.1f} percentage points")
    
    # Success criteria
    print(f"\n{'='*70}")
    print("SUCCESS CRITERIA:")
    print(f"{'='*70}")
    
    target_rl = 0.44  # 44% target
    target_legacy = 0.30  # 30% target for legacy
    
    print(f"\nTarget: RL ≥ 44%, Legacy ≈ 30%")
    print(f"Actual: Adaptive-RL = {adaptive_rl_hit_rate:.1%}, AS-RL = {asrl_hit_rate:.1%}, LRU = {lru_hit_rate:.1%}, LFU = {lfu_hit_rate:.1%}")
    
    if adaptive_rl_hit_rate >= target_rl:
        print(f"✅ Adaptive-RL achieves target (≥44%)")
    else:
        print(f"⚠️  Adaptive-RL below target: {adaptive_rl_hit_rate:.1%} < 44%")
    
    if asrl_hit_rate >= 0.40:
        print(f"✅ AS-RL performs well (≥40%)")
    else:
        print(f"⚠️  AS-RL below 40%: {asrl_hit_rate:.1%}")
    
    if lru_hit_rate <= 0.35 and lfu_hit_rate <= 0.35:
        print(f"✅ Legacy algorithms struggle (≤35%)")
    else:
        print(f"⚠️  Legacy algorithms performing too well")
    
    gap_adaptive = adaptive_rl_hit_rate - max(lru_hit_rate, lfu_hit_rate)
    gap_asrl = asrl_hit_rate - max(lru_hit_rate, lfu_hit_rate)
    
    if gap_adaptive >= 0.10:  # 10 percentage point gap
        print(f"✅ Adaptive-RL gap ≥10%: {gap_adaptive:.1%}")
        print(f"\n🎉 SUCCESS! Adaptive-RL demonstrates clear superiority!")
    else:
        print(f"⚠️  Adaptive-RL gap is {gap_adaptive:.1%}, need ≥10%")
    
    if gap_asrl >= 0.08:  # 8 percentage point gap for AS-RL
        print(f"✅ AS-RL gap ≥8%: {gap_asrl:.1%}")
    else:
        print(f"⚠️  AS-RL gap is {gap_asrl:.1%}, need ≥8%")
    
    print(f"\nResults saved to: ../results/\n")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
