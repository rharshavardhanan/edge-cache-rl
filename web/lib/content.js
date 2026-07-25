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
    title: "One of my own reported numbers did not reproduce",
    body: "Re-running the committed code to build this page put AS-RL at 36.05 percent on seed 42. My README says about 42.3 percent. LRU, LFU and Adaptive-RL all reproduced to five decimal places in that same run, so this is not a general nondeterminism problem, it is one stale number I never re-checked after changing the agent. I have left the README figure visible on this page rather than quietly correcting it.",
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
  "Implement ARC and 2Q as baselines, and re-run everything against them.",
  "Run twenty or more seeds and report a proper interval instead of a point estimate.",
  "Tune on one workload and report on a different one.",
  "Replace the synthetic generator with a public trace, so the workload is not mine to shape.",
];
