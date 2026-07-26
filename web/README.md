# Edge Cache RL, project site

The presentation site for the Edge Cache RL experiment. Next.js (App Router, JSX),
Tailwind v4, Remotion for the explainer film, React Three Fiber for the cache wall.

## Run

```bash
npm install
npm run dev          # http://localhost:3000
npm run build
```

## The explainer film

The video is a real Remotion composition. The page embeds it through
`@remotion/player`, so what plays in the browser is the same code the renderer
turns into a file. There is no separate "web version" to drift out of sync.

```bash
npm run video:studio   # edit the composition visually
npm run video:render   # writes public/explainer.mp4
```

Composition source is in `video/`. Every scene timing lives in `video/theme.js`.

## Where the numbers come from

Nothing on the page is typed in by hand. `lib/data.js` holds values taken from
the JSON artefacts in `../research/results/`, and `lib/timeseries.json` is a copy of
`../research/results/timeseries_seed42.json`.

That timeseries file is produced by `../research/experiments/export_timeseries.py`, which
re-runs the committed simulator. Two things came out of that re-run and both are
reported on the page:

- LRU, LFU and Adaptive-RL reproduce their recorded numbers to five decimals.
- AS-RL measured 36.05% where the README claimed about 42.3%. Diagnosing that
  turned up a scale bug in the shared scoring function: `exp(-recency / 20)`
  against a median recency of 492 underflows to about 1e-11, so the recency
  weight multiplied nothing. Fixing the scale moved AS-RL to 44.26%.
- The site now also plots `Score-only`, the same scoring function with no
  learning at all. It finishes within 0.35 pp of both learned policies, and at
  a fixed decay of 1000 it beats them outright. See the root README.

The site also plots the hit-rate series natively instead of showing
`../research/results/hit_rate_comparison.png`, because that image draws Adaptive-RL and
AS-RL in the same grey and the two cannot be told apart.

Regenerate with:

```bash
python3 ../research/experiments/export_timeseries.py
cp ../research/results/timeseries_seed42.json lib/timeseries.json
```

## Object sizes

The `#sizes` section runs on `lib/size_aware.json`, produced by
`../research/experiments/size_aware.py`. Objects there have heavy-tailed sizes
and the cache is limited by bytes, so two metrics exist and disagree: object hit
rate and byte hit rate. The scatter plots one against the other because both are
percentages of the same kind, which makes a single pair of axes honest.

The byte simulator is validated against the slot simulator: with uniform sizes
it reproduces the old numbers exactly. See
`../research/experiments/test_byte_simulator.py`.

## Colour

Series colours are the validated categorical slots from the data-viz palette, in
fixed order: blue LRU, orange LFU, aqua Adaptive-RL, yellow AS-RL, magenta
Score-only. The page accent is the Adaptive-RL hue.

The site is **dark only**. There is no toggle and no light tokens, and
`color-scheme: dark` is pinned on the root so controls and scrollbars follow
regardless of the operating system setting. All five series clear 3:1 against the
dark surface, so the light-mode contrast warning that used to apply here is gone.

## Checks

```bash
BASE=http://localhost:3000 node scripts/shots.mjs         # section screenshots
BASE=http://localhost:3000 node scripts/a11y.mjs          # reduced motion, console errors
BASE=http://localhost:3000 node scripts/reveal-check.mjs  # nothing stuck invisible
BASE=http://localhost:3000 node scripts/theme-check.mjs   # dark under every OS setting
```

`reveal-check.mjs` exists because of a real bug: `Reveal` used
`viewport={{ amount: 0.25 }}`, which is unreachable once a block is taller than
four viewports. The limits column grew to 4,344 px on mobile, its maximum
possible intersection ratio was 0.194, and it never appeared. The threshold is
now `"some"`. The check scrolls the whole page at desktop and mobile widths and
fails if any `[data-reveal]` is still transparent.

Both need a running server. `shots.mjs` also takes `WIDTH`, `HEIGHT` and
`TARGETS`.
