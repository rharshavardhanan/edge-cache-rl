export const POLICIES = [
  {
    id: "lru",
    name: "LRU",
    full: "Least Recently Used",
    rule: "evict argmin(last_used)",
    colorVar: "--s-lru",
    idea: "Throw out whatever has gone longest without being asked for.",
    breaks:
      "It only remembers the last access. An item requested a thousand times looks identical to an item requested once, as soon as something newer arrives.",
    file: "src/policies/lru.py",
  },
  {
    id: "lfu",
    name: "LFU",
    full: "Least Frequently Used",
    rule: "evict argmin(frequency)",
    colorVar: "--s-lfu",
    idea: "Throw out whatever has been asked for the fewest times.",
    breaks:
      "Its counter only goes up. One viral item that gets 300 requests and is then never wanted again outranks everything else for the rest of the run, and cannot be evicted.",
    file: "src/policies/lfu.py",
  },
  {
    id: "adaptive-rl",
    name: "Adaptive-RL",
    full: "Continuous weight adaptation",
    rule: "evict argmin(wR · recency + wF · frequency)",
    colorVar: "--s-rl",
    idea: "Score every item with a weighted blend of recency and frequency, and move the weights while the run is happening.",
    breaks:
      "Two hyperparameters I tuned by hand until the number looked good. That is a real risk of overfitting to this workload, and I have not ruled it out.",
    file: "src/policies/adaptive_rl_agent.py",
  },
  {
    id: "as-rl",
    name: "AS-RL",
    full: "Q-learning over three presets",
    rule: "Q[state][action] += lr · (reward - Q)",
    colorVar: "--s-asrl",
    idea: "Instead of nudging the weights continuously, pick between three fixed weight presets with a small Q-table.",
    breaks:
      "The discount is zero, so this is a contextual bandit rather than full reinforcement learning. With 15 states it is explainable, but it cannot represent anything subtle.",
    file: "src/policies/asRL.py",
  },
];

export const APPLICATIONS = [
  {
    id: "cdn",
    title: "CDN edge nodes",
    body: "A point of presence holds a tiny fraction of a catalogue and decides constantly what to keep near the user. A miss is a trip back to origin across the network, which is exactly the 10 ms against 200 ms gap the simulator models.",
    reality:
      "This is the setting the LRB paper targets, and it does it on real production traces inside Apache Traffic Server. My simulator is several orders of magnitude away from that.",
    refId: "song2020",
  },
  {
    id: "mobile",
    title: "Mobile and 5G base stations",
    body: "What is popular at a stadium at 8pm is not what is popular at the same tower at 8am. Popularity moves in space and in time, so a fixed rule is wrong at least twice a day.",
    reality:
      "Sadeghi and colleagues use Q-learning for precisely this, prefetching over a slow backhaul during off-peak hours.",
    refId: "sadeghi2019",
  },
  {
    id: "db",
    title: "Database buffer pools",
    body: "A buffer pool decides which disk pages stay in memory. A sequential scan of a large table is the textbook disaster: it touches millions of pages once each, and plain LRU dutifully evicts the working set to make room for pages it will never read again.",
    reality:
      "This is why real database engines use LRU-K or 2Q rather than LRU. Both of those defences predate my project by thirty years.",
    refId: "oneil1993",
  },
  {
    id: "keyvalue",
    title: "Application caches",
    body: "Redis and Memcached in front of a database face the same question with a live traffic mix: steady popular keys, a periodic reporting job, and the occasional item that trends for an hour and then dies.",
    reality:
      "Production systems here usually prefer predictable eviction over a marginally better hit rate, because an adaptive policy is harder to reason about at 3am.",
    refId: "megiddo2003",
  },
];

export const LIMITATIONS = [
  {
    title: "Object sizes are synthetic too",
    body: "The size-aware results use a lognormal size distribution I chose, independent of popularity. In a real CDN size and popularity are correlated, because video segments are both large and frequently requested, and that correlation is exactly what a size-aware policy exploits. Using the size column from a real trace would settle this and is the highest-value thing left to do.",
  },
  {
    title: "The size-aware reference is not a true optimum",
    body: "Optimal offline caching with variable object sizes is NP-hard, so the dashed reference in the size section is furthest-next-use applied until the object fits, which is only an approximation. The size-aware policy beats it on object hit rate, which demonstrates that rather than disproving the policy. The 56.74 percent Belady figure in the equal-size results is a true optimum; this one is not.",
  },
  {
    title: "A policy with no learning at all beats every learned one",
    body: "The Score-only control uses the same scoring function with fixed weights and no learning. With the recency decay set to 1000 it reaches 47.2 and 47.0 percent on the two seeds, above every reinforcement learning variant here. That is the most important number on this page. It does not mean the RL is broken, it means that on this workload the scoring function was the whole story and the learning was not adding to it.",
  },
  {
    title: "The recency decay was wrong by a factor of about 25",
    body: "The score used exp(-recency / 20) while the median recency of a cached item is 492, so that term evaluated to about 1e-11 and the weight multiplying it did nothing. Fixing the scale moved AS-RL from 36.05 to 44.26 percent. Every earlier claim I made about learned weights was really a claim about a term that had underflowed to zero.",
  },
  {
    title: "One of my own reported numbers did not reproduce",
    body: "Re-running the committed code put AS-RL at 36.05 percent on seed 42, where my README claimed about 42.3. LRU, LFU and Adaptive-RL reproduced to five decimal places in that same run, so it was one stale number rather than nondeterminism. The 44.26 percent shown now is after the decay fix.",
  },
  {
    title: "Fixing the decay makes Adaptive-RL worse and I cannot explain why",
    body: "The same fix that gains AS-RL 8.2 points costs Adaptive-RL 5.2. My hypothesis was its shift-detection branch, which multiplies the recency score by three and would have been harmless while that score was 1e-11. Removing the multiplier did not recover the loss: 41.31 and 41.25 percent across the seeds. So the hypothesis is wrong and the cause is still open. Adaptive-RL is left unchanged rather than patched on a guess.",
  },
  {
    title: "Two seeds cannot support a confidence interval",
    body: "The gap between Adaptive-RL and LFU averages 11.4 points across seeds 42 and 123, but with n = 2 the 95 percent interval runs from below zero to above 27 points. That interval contains zero. The effect looks large and consistent, and the statistics as run do not establish it. Fixing this needs twenty or thirty seeds, not two.",
  },
  {
    title: "The workload is synthetic, and I wrote it",
    body: "I generated the traffic and I also designed the policy meant to beat it. The one-time viral spike is in the generator specifically because it is the known LFU failure mode. That makes the LFU result close to a foregone conclusion rather than a discovery.",
  },
  {
    title: "The baselines are too weak",
    body: "LRU and LFU are the textbook policies, not the state of the art. ARC has self-tuned between recency and frequency since 2003 without any learning at all, and 2Q has resisted one-time spikes since 1994. Neither is implemented here. Until Adaptive-RL is compared against ARC, the honest claim is that it beats two weak baselines.",
  },
  {
    title: "The hyperparameters were tuned on the test workload",
    body: "The learning rate, the initial weights and the update interval were adjusted while watching the final hit rate on this workload. There is no held-out workload. Some part of the 7.7 point gain over LRU is very likely fitted to this exact traffic mix.",
  },
  {
    title: "Eviction is a linear scan",
    body: "The simulator scans all 125 cached items on every miss. That is fine for measuring hit rate, which is what this project measures, but it says nothing about whether the policy is fast enough to sit in a real request path. ARC is constant time per request. Mine is not.",
  },
];

export const FUTURE = [
  "Replace the synthetic sizes with the size column from a real trace, so size and popularity are correlated the way they are in production.",
  "Let the agent learn the size exponent. That is a decision with real consequences, unlike the recency and frequency weights it was tuning before.",
  "Implement ARC and 2Q as baselines, and re-run everything against them.",
  "Run twenty or more seeds and report a proper interval instead of a point estimate.",
  "Tune on one workload and report on a different one.",
  "Replace the synthetic generator with a public trace, so the workload is not mine to shape.",
];
