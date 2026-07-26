export const T = {
  bg: "#08090a",
  raised: "#101215",
  ink: "#f5f5f7",
  ink2: "#a9adb4",
  ink3: "#797e86",
  line: "#22262c",
  accent: "#21c98d",

  lru: "#3987e5",
  lfu: "#d95926",
  rl: "#199e70",
  asrl: "#c98500",

  sans: "Geist, system-ui, -apple-system, sans-serif",
  mono: "Geist Mono, ui-monospace, SFMono-Regular, monospace",
};

export const EASE = [0.16, 1, 0.3, 1];
export const EASE_IN_OUT = [0.65, 0, 0.35, 1];

export const FPS = 30;

export const SCENES = {
  title: { from: 0, duration: 105 },
  whatIsCache: { from: 105, duration: 165 },
  eviction: { from: 270, duration: 165 },
  lruFails: { from: 435, duration: 180 },
  lfuTrap: { from: 615, duration: 195 },
  theIdea: { from: 810, duration: 210 },
  results: { from: 1020, duration: 240 },
  outro: { from: 1260, duration: 120 },
};

export const TOTAL_FRAMES = SCENES.outro.from + SCENES.outro.duration;
