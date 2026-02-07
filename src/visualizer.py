
import matplotlib
matplotlib.use('Agg')  # Non-interactive backend
import matplotlib.pyplot as plt
import numpy as np
from typing import Dict, Any, List
from collections import Counter
import os


class Visualizer:
    def __init__(self, output_dir: str = "../results"):
        self.output_dir = output_dir
        os.makedirs(output_dir, exist_ok=True)
        
        plt.style.use('seaborn-v0_8-darkgrid')
        plt.rcParams['figure.figsize'] = (12, 6)
        plt.rcParams['font.size'] = 11
    
    def plot_hit_rate_comparison(self, results: Dict, window_size: int, shift_point: int = None):
        fig, ax = plt.subplots(figsize=(12, 6))
        
        colors = {'LRU': '#1f77b4', 'LFU': '#ff7f0e', 'Q-Learning': '#2ca02c'}
        
        for policy_name, res in results.items():
            hit_rates = res['hit_rate_history']
            x = np.arange(len(hit_rates)) * window_size
            ax.plot(x, hit_rates, label=policy_name, linewidth=2,
                   color=colors.get(policy_name, 'gray'), alpha=0.8)
        
        if shift_point:
            ax.axvline(x=shift_point, color='red', linestyle='--', linewidth=2, alpha=0.7, label='Popularity Shift')
        
        ax.set_xlabel('Number of Requests', fontsize=12, fontweight='bold')
        ax.set_ylabel('Cache Hit Rate', fontsize=12, fontweight='bold')
        ax.set_title('Cache Hit Rate Over Time', fontsize=14, fontweight='bold')
        ax.legend(loc='best', fontsize=11)
        ax.grid(True, alpha=0.3)
        ax.set_ylim([0, 1])
        ax.yaxis.set_major_formatter(plt.FuncFormatter(lambda y, _: f'{y:.0%}'))
        
        plt.tight_layout()
        save_path = os.path.join(self.output_dir, 'hit_rate_comparison.png')
        plt.savefig(save_path, dpi=300, bbox_inches='tight')
        print(f"✓ Saved: {save_path}")
        plt.close()
    
    def plot_latency_comparison(self, results: Dict):
        """Bar chart comparing average latency."""
        fig, ax = plt.subplots(figsize=(10, 6))
        
        policies = list(results.keys())
        latencies = [results[p]['average_latency'] for p in policies]
        colors = ['#1f77b4', '#ff7f0e', '#2ca02c']
        
        bars = ax.bar(policies, latencies, color=colors[:len(policies)], alpha=0.7, edgecolor='black', linewidth=1.5)
        
        for bar in bars:
            height = bar.get_height()
            ax.text(bar.get_x() + bar.get_width()/2., height, f'{height:.1f}ms',
                   ha='center', va='bottom', fontsize=11, fontweight='bold')
        
        ax.set_ylabel('Average Latency (ms)', fontsize=12, fontweight='bold')
        ax.set_title('Average Latency Comparison', fontsize=14, fontweight='bold')
        ax.grid(axis='y', alpha=0.3)
        
        plt.tight_layout()
        save_path = os.path.join(self.output_dir, 'latency_comparison.png')
        plt.savefig(save_path, dpi=300, bbox_inches='tight')
        print(f"✓ Saved: {save_path}")
        plt.close()
    
    def plot_learning_curve(self, results: Dict, window_size: int):
        """Plot RL learning progress."""
        if 'Q-Learning' not in results:
            return
        
        rl_results = results['Q-Learning']
        hit_rates = rl_results['hit_rate_history']
        
        fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 5))
        
        x = np.arange(len(hit_rates)) * window_size
        ax1.plot(x, hit_rates, linewidth=2, color='#2ca02c', alpha=0.8)
        ax1.set_xlabel('Number of Requests', fontsize=11, fontweight='bold')
        ax1.set_ylabel('Hit Rate', fontsize=11, fontweight='bold')
        ax1.set_title('Q-Learning: Hit Rate Over Time', fontsize=13, fontweight='bold')
        ax1.grid(True, alpha=0.3)
        ax1.yaxis.set_major_formatter(plt.FuncFormatter(lambda y, _: f'{y:.0%}'))
        
        if 'rl_stats' in rl_results:
            stats = rl_results['rl_stats']
            ax2.text(0.5, 0.7, f"Q-Table Size: {stats['q_table_size']:,}", ha='center', fontsize=14, transform=ax2.transAxes)
            ax2.text(0.5, 0.5, f"Unique States: {stats['unique_states']:,}", ha='center', fontsize=14, transform=ax2.transAxes)
            ax2.text(0.5, 0.3, f"Final ε: {stats['exploration_rate']:.4f}", ha='center', fontsize=14, transform=ax2.transAxes)
            ax2.set_title('Q-Learning Statistics', fontsize=13, fontweight='bold')
            ax2.axis('off')
        
        plt.tight_layout()
        save_path = os.path.join(self.output_dir, 'learning_curve.png')
        plt.savefig(save_path, dpi=300, bbox_inches='tight')
        print(f"✓ Saved: {save_path}")
        plt.close()
    
    def plot_shift_adaptation(self, results: Dict, shift_point: int, window_size: int):
        """Zoom in on behavior around popularity shift."""
        fig, ax = plt.subplots(figsize=(12, 6))
        
        shift_window = shift_point // window_size
        window_range = 20
        colors = {'LRU': '#1f77b4', 'LFU': '#ff7f0e', 'Q-Learning': '#2ca02c'}
        
        for policy_name, res in results.items():
            hit_rates = res['hit_rate_history']
            start_idx = max(0, shift_window - window_range)
            end_idx = min(len(hit_rates), shift_window + window_range)
            
            x = np.arange(start_idx, end_idx) * window_size
            y = hit_rates[start_idx:end_idx]
            ax.plot(x, y, label=policy_name, linewidth=2.5,
                   color=colors.get(policy_name, 'gray'), marker='o', markersize=4, alpha=0.8)
        
        ax.axvline(x=shift_point, color='red', linestyle='--', linewidth=3, alpha=0.7, label='Popularity Shift')
        ax.set_xlabel('Number of Requests', fontsize=12, fontweight='bold')
        ax.set_ylabel('Cache Hit Rate', fontsize=12, fontweight='bold')
        ax.set_title('Adaptation to Popularity Shift', fontsize=14, fontweight='bold')
        ax.legend(loc='best', fontsize=11)
        ax.grid(True, alpha=0.3)
        ax.yaxis.set_major_formatter(plt.FuncFormatter(lambda y, _: f'{y:.0%}'))
        
        plt.tight_layout()
        save_path = os.path.join(self.output_dir, 'shift_adaptation.png')
        plt.savefig(save_path, dpi=300, bbox_inches='tight')
        print(f"✓ Saved: {save_path}")
        plt.close()
    
    def plot_traffic_distribution(self, requests: List[int], top_k: int = 50):
        """Visualize Zipf distribution."""
        counts = Counter(requests)
        top_items = counts.most_common(top_k)
        
        fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 5))
        
        ranks = np.arange(1, len(top_items) + 1)
        frequencies = [count for _, count in top_items]
        
        ax1.loglog(ranks, frequencies, 'o-', linewidth=2, markersize=6, alpha=0.7)
        ax1.set_xlabel('Content Rank', fontsize=11, fontweight='bold')
        ax1.set_ylabel('Request Frequency', fontsize=11, fontweight='bold')
        ax1.set_title('Zipf Distribution (Log-Log)', fontsize=13, fontweight='bold')
        ax1.grid(True, alpha=0.3)
        
        window = len(requests) // 100
        time_buckets = [requests[i:i+window] for i in range(0, len(requests), window)]
        unique_per_bucket = [len(set(bucket)) for bucket in time_buckets]
        
        ax2.plot(unique_per_bucket, linewidth=2, color='#ff7f0e')
        ax2.set_xlabel('Time Window', fontsize=11, fontweight='bold')
        ax2.set_ylabel('Unique Content Items', fontsize=11, fontweight='bold')
        ax2.set_title('Content Diversity Over Time', fontsize=13, fontweight='bold')
        ax2.grid(True, alpha=0.3)
        
        plt.tight_layout()
        save_path = os.path.join(self.output_dir, 'traffic_distribution.png')
        plt.savefig(save_path, dpi=300, bbox_inches='tight')
        print(f"✓ Saved: {save_path}")
        plt.close()
    
    def generate_all_plots(self, results: Dict, requests: List[int], shift_point: int, window_size: int):
        """Generate complete set of plots."""
        print("\n" + "="*60)
        print("GENERATING VISUALIZATIONS")
        print("="*60)
        
        self.plot_hit_rate_comparison(results, window_size, shift_point)
        self.plot_latency_comparison(results)
        self.plot_learning_curve(results, window_size)
        self.plot_shift_adaptation(results, shift_point, window_size)
        self.plot_traffic_distribution(requests)
        
        print(f"\n✓ All plots saved to: {self.output_dir}/")
