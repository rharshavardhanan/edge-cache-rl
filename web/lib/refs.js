export const REFERENCES = [
  {
    id: "belady1966",
    authors: "L. A. Belady",
    year: 1966,
    title: "A study of replacement algorithms for a virtual-storage computer",
    venue: "IBM Systems Journal 5(2), 78 to 101",
    url: "https://ieeexplore.ieee.org/document/5388441",
    group: "Classical policies",
    takeaway:
      "Defines the optimal offline policy: evict whatever is needed furthest in the future. It needs the future, so nobody can run it, but it is the ceiling every real policy is measured against.",
  },
  {
    id: "oneil1993",
    authors: "E. J. O'Neil, P. E. O'Neil, G. Weikum",
    year: 1993,
    title: "The LRU-K page replacement algorithm for database disk buffering",
    venue: "ACM SIGMOD",
    url: "https://dl.acm.org/doi/10.1145/170035.170081",
    group: "Classical policies",
    takeaway:
      "Showed that plain LRU throws away information by only remembering the last access. Keeping the last K access times is enough to tell a genuinely hot page from a page touched once.",
  },
  {
    id: "johnson1994",
    authors: "T. Johnson, D. Shasha",
    year: 1994,
    title: "2Q: A low overhead high performance buffer management replacement algorithm",
    venue: "VLDB",
    url: "https://www.vldb.org/conf/1994/P439.PDF",
    group: "Classical policies",
    takeaway:
      "The two-queue idea: admit new items to a probationary queue first, promote only on a second access. This is the cheapest known defence against exactly the one-time viral spike my workload injects.",
  },
  {
    id: "jiang2002",
    authors: "S. Jiang, X. Zhang",
    year: 2002,
    title: "LIRS: An efficient low inter-reference recency set replacement policy to improve buffer cache performance",
    venue: "ACM SIGMETRICS",
    url: "https://dl.acm.org/doi/10.1145/511334.511340",
    group: "Classical policies",
    takeaway:
      "Uses the gap between the last two references rather than recency itself. Where my agent learns a recency and frequency weighting, LIRS gets a similar effect from one better-chosen statistic.",
  },
  {
    id: "megiddo2003",
    authors: "N. Megiddo, D. S. Modha",
    year: 2003,
    title: "ARC: A self-tuning, low overhead replacement cache",
    venue: "USENIX FAST",
    url: "https://www.usenix.org/conference/fast-03/arc-self-tuning-low-overhead-replacement-cache",
    group: "Classical policies",
    takeaway:
      "The closest classical relative of my Adaptive-RL agent, and the paper that reframed the project for me. ARC continuously rebalances between recency and frequency with no learning rate and no training, using ghost lists. It is the baseline I should have implemented and did not, which is the biggest single gap in my evaluation.",
  },
  {
    id: "vietri2018",
    authors: "G. Vietri, L. V. Rodriguez, W. A. Martinez, S. Lyons, J. Liu, R. Rangaswami, G. Narasimhan, M. Zhao",
    year: 2018,
    title: "Driving cache replacement with ML-based LeCaR",
    venue: "USENIX HotStorage",
    url: "https://www.usenix.org/conference/hotstorage18/presentation/vietri",
    group: "Learned caching",
    takeaway:
      "LeCaR treats LRU and LFU as two experts and uses regret minimisation to shift weight toward whichever is currently doing better. My Adaptive-RL agent is a cruder version of the same intuition, so this paper is the honest prior art for what I built.",
  },
  {
    id: "rodriguez2021",
    authors: "L. V. Rodriguez, F. Yusuf, S. Lyons, E. Paz, R. Rangaswami, J. Liu, M. Zhao, G. Narasimhan",
    year: 2021,
    title: "Learning cache replacement with CACHEUS",
    venue: "USENIX FAST",
    url: "https://www.usenix.org/conference/fast21/presentation/rodriguez",
    group: "Learned caching",
    takeaway:
      "The follow-up to LeCaR. It adds scan-resistant and churn-resistant experts and, importantly, evaluates across many workloads and cache sizes with paired t-tests. Its evaluation is the standard my two-seed sweep falls well short of.",
  },
  {
    id: "song2020",
    authors: "Z. Song, D. S. Berger, K. Li, W. Lloyd",
    year: 2020,
    title: "Learning relaxed Belady for content distribution network caching",
    venue: "USENIX NSDI",
    url: "https://www.usenix.org/conference/nsdi20/presentation/song",
    group: "Learned caching",
    takeaway:
      "Learns to approximate the offline optimum instead of learning a heuristic weighting, and runs inside Apache Traffic Server on real CDN traces. This is what the CDN application of my project would actually have to look like to matter.",
  },
  {
    id: "watkins1992",
    authors: "C. J. C. H. Watkins, P. Dayan",
    year: 1992,
    title: "Q-learning",
    venue: "Machine Learning 8, 279 to 292",
    url: "https://link.springer.com/article/10.1007/BF00992698",
    group: "Reinforcement learning",
    takeaway:
      "The update rule the AS-RL policy uses directly. I set the discount to zero, which means I am solving a contextual bandit rather than a full sequential problem, and this paper is where that distinction is made precise.",
  },
  {
    id: "sutton2018",
    authors: "R. S. Sutton, A. G. Barto",
    year: 2018,
    title: "Reinforcement learning: An introduction (2nd edition)",
    venue: "MIT Press",
    url: "http://incompleteideas.net/book/the-book-2nd.html",
    group: "Reinforcement learning",
    takeaway:
      "Where the epsilon-greedy schedule, the state discretisation and the bandit framing came from. Chapter 2 is the reason AS-RL has only 15 states rather than a neural network.",
  },
  {
    id: "sadeghi2019",
    authors: "A. Sadeghi, F. Sheikholeslami, G. B. Giannakis",
    year: 2019,
    title: "Optimal and scalable caching for 5G using reinforcement learning of space-time popularities",
    venue: "IEEE Journal of Selected Topics in Signal Processing 12(1), 180 to 190",
    url: "https://arxiv.org/abs/1708.06698",
    group: "Reinforcement learning",
    takeaway:
      "Applies RL to caching at wireless base stations, where popularity shifts by location and time of day. This is the setting where an adaptive policy has the clearest advantage over a fixed one.",
  },
  {
    id: "breslau1999",
    authors: "L. Breslau, P. Cao, L. Fan, G. Phillips, S. Shenker",
    year: 1999,
    title: "Web caching and Zipf-like distributions: Evidence and implications",
    venue: "IEEE INFOCOM",
    url: "https://ieeexplore.ieee.org/document/749260",
    group: "Workload modelling",
    takeaway:
      "The empirical justification for generating requests from a Zipf distribution rather than uniformly. It also derives why hit rate grows only logarithmically with cache size, which is why a capacity of 125 out of 10,000 items caps everyone well below 50 percent.",
  },
  {
    id: "zipf1949",
    authors: "G. K. Zipf",
    year: 1949,
    title: "Human behavior and the principle of least effort",
    venue: "Addison-Wesley",
    url: "https://archive.org/details/humanbehaviorpri0000zipf",
    group: "Workload modelling",
    takeaway:
      "The original power-law observation the traffic generator is built on.",
  },
];

export const REF_GROUPS = [
  "Classical policies",
  "Learned caching",
  "Reinforcement learning",
  "Workload modelling",
];
