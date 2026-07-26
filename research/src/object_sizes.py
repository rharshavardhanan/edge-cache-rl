"""
Object sizes.

The original simulator gave every item a hard-coded size of 100, so the cache
was limited by a count of slots. Real caches are limited by bytes, and real
object sizes are heavy-tailed: most objects are small, a few are enormous, and
the big ones dominate how much space you actually have.

Sizes here are drawn from a lognormal, which is the usual first-order model for
web object sizes, and are deterministic per content id: the same object always
has the same size, on every run and in every policy, so all policies see an
identical workload.

These sizes are still synthetic. Using the size column from a real trace is the
next step and is a bigger improvement than anything tunable here.
"""

from typing import Dict, Iterable

import numpy as np

# Median about 10 KB with a long tail into the megabytes. Clamped so that no
# single object can be a large fraction of the cache, which would make the
# comparison between policies mostly noise.
DEFAULT_MU = np.log(10_000.0)
DEFAULT_SIGMA = 1.8
MIN_BYTES = 200
MAX_BYTES = 8 * 1024 * 1024


def build_size_table(
    content_ids: Iterable[int],
    seed: int = 42,
    mu: float = DEFAULT_MU,
    sigma: float = DEFAULT_SIGMA,
    min_bytes: int = MIN_BYTES,
    max_bytes: int = MAX_BYTES,
) -> Dict[int, int]:
    """
    Map every content id to a fixed size in bytes.

    Size is independent of popularity. In a real CDN they are weakly correlated
    (video segments are both large and popular), so this is the neutral choice
    rather than the realistic one, and it is worth revisiting with a real trace.
    """
    ids = sorted(set(int(c) for c in content_ids))
    rng = np.random.default_rng(seed)
    raw = rng.lognormal(mean=mu, sigma=sigma, size=len(ids))
    sizes = np.clip(np.rint(raw), min_bytes, max_bytes).astype(np.int64)
    return {cid: int(s) for cid, s in zip(ids, sizes)}


def describe(size_table: Dict[int, int]) -> Dict[str, float]:
    v = np.fromiter(size_table.values(), dtype=np.int64)
    return {
        "objects": int(v.size),
        "total_bytes": int(v.sum()),
        "min_bytes": int(v.min()),
        "median_bytes": float(np.median(v)),
        "mean_bytes": float(v.mean()),
        "p90_bytes": float(np.percentile(v, 90)),
        "p99_bytes": float(np.percentile(v, 99)),
        "max_bytes": int(v.max()),
        # How skewed the footprint is: what share of all bytes the largest 1%
        # of objects account for.
        "top1pct_share_of_bytes": float(
            np.sort(v)[-max(1, v.size // 100):].sum() / v.sum()
        ),
    }
