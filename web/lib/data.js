export const CONFIG = {
  numContents: 10000,
  totalRequests: 150000,
  cacheCapacity: 125,
  windowSize: 1000,
  seeds: [42, 123],
  hitLatencyMs: 10,
  missLatencyMs: 200,
};

export const RUNS = [
  {
    seed: 42,
    lru: { hitRate: 0.35191333333333336, latency: 133.13646666666668 },
    lfu: { hitRate: 0.31404666666666664, latency: 140.33113333333333 },
    adaptiveRl: { hitRate: 0.44092, latency: 116.2252 },
  },
  {
    seed: 123,
    lru: { hitRate: 0.3536, latency: 132.816 },
    lfu: { hitRate: 0.3167466666666667, latency: 139.81813333333332 },
    adaptiveRl: { hitRate: 0.41812666666666665, latency: 120.55593333333333 },
  },
];

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

export const MEANS = {
  lru: {
    hitRate: mean(RUNS.map((r) => r.lru.hitRate)),
    latency: mean(RUNS.map((r) => r.lru.latency)),
  },
  lfu: {
    hitRate: mean(RUNS.map((r) => r.lfu.hitRate)),
    latency: mean(RUNS.map((r) => r.lfu.latency)),
  },
  adaptiveRl: {
    hitRate: mean(RUNS.map((r) => r.adaptiveRl.hitRate)),
    latency: mean(RUNS.map((r) => r.adaptiveRl.latency)),
  },
};

export const RL_VS_LFU_GAP = {
  meanGap: 0.11412666666666665,
  stdGap: 0.018026508875049075,
  n: 2,
  ci95Low: -0.047832480000000205,
  ci95High: 0.2760858133333335,
};

export const REPRODUCIBLE_SAME_SEED = true;

export const AS_RL = {
  beforeFix: 0.3604866666666667,
  afterFix: 0.4426466666666667,
  readmeClaim: 0.423,
  seed: 42,
};

export const SCORE_ONLY = {
  adaptiveScale: { seed42: 0.4391733333333333, seed123: 0.4492333333333333 },
  decay1000: { seed42: 0.47234, seed123: 0.4702666666666667 },
};

export const BELADY = { seed42: 0.56742, seed123: 0.5686333333333333 };

export const FINAL_STATE = {
  adaptiveRl: {
    recencyWeight: 0.9,
    frequencyWeight: 0.1,
    shiftDetected: true,
    weightUpperBound: 0.9,
  },
};

export const WORKLOAD = [
  {
    id: "steady",
    label: "Steady popular",
    pct: 40.06,
    idRange: "0 to 79",
    blurb: "The genuinely popular items. Every policy should learn these.",
  },
  {
    id: "random",
    label: "Random long tail",
    pct: 40.181333333333335,
    idRange: "450 to 9,999",
    blurb: "Noise. Mostly unhittable, and it eats cache space.",
  },
  {
    id: "periodic",
    label: "Periodic",
    pct: 16.908,
    idRange: "80 to 199",
    blurb: "Items that come back on a cycle, then go quiet again.",
  },
  {
    id: "viral",
    label: "One-time viral",
    pct: 1.6,
    idRange: "350 to 449",
    blurb: "A spike of 300 requests, then never again. This is the LFU trap.",
  },
  {
    id: "bursty",
    label: "Bursty",
    pct: 1.2506666666666666,
    idRange: "200 to 349",
    blurb: "Short spikes of 40 to 80 requests at unpredictable times.",
  },
];

export const WORKLOAD_DETAIL = {
  periodicCycleCount: 25,
  periodicIntervalMin: 3000,
  periodicIntervalMax: 21000,
  viralUniqueItems: 8,
  viralMaxRequestsPerItem: 300,
};

export const AS_RL_ACTIONS = [
  { name: "RecencyHeavy", recency: 0.85, frequency: 0.15 },
  { name: "Balanced", recency: 0.6, frequency: 0.4 },
  { name: "FrequencyHeavy", recency: 0.4, frequency: 0.6 },
];

export const pct = (x, dp = 1) => `${(x * 100).toFixed(dp)}%`;
export const pp = (x, dp = 1) =>
  `${x >= 0 ? "+" : ""}${(x * 100).toFixed(dp)} pp`;
