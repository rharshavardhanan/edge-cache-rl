"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import sizeAware from "@/lib/size_aware.json";

/*
 * Object hit rate against byte hit rate, one point per policy.
 *
 * Both axes are percentages of the same kind, so a scatter is the honest form
 * here: it shows the trade-off directly instead of forcing two different
 * measures onto one bar chart with two scales. Identity comes from a direct
 * label on every point, never from colour alone.
 */

const W = 900;
const H = 520;
const PAD = { top: 28, right: 168, bottom: 56, left: 62 };
const plotW = W - PAD.left - PAD.right;
const plotH = H - PAD.top - PAD.bottom;

const SEED = "42";
const row = sizeAware[SEED];

// Bounds follow the data. Size-aware policies push byte hit rate far lower
// than the size-blind ones, so a hard-coded window silently clips points.
const ALL_X = Object.values(row.policies).map((s) => s.object_hit_rate)
  .concat([row.opt_approx.object_hit_rate]);
const ALL_Y = Object.values(row.policies).map((s) => s.byte_hit_rate)
  .concat([row.opt_approx.byte_hit_rate]);
const pad = (lo, hi, frac = 0.12) => {
  const span = hi - lo || 0.1;
  return [lo - span * frac, hi + span * frac];
};
const [X_MIN, X_MAX] = pad(Math.min(...ALL_X), Math.max(...ALL_X));
const [Y_MIN, Y_MAX] = pad(Math.min(...ALL_Y), Math.max(...ALL_Y));

const xOf = (v) => PAD.left + ((v - X_MIN) / (X_MAX - X_MIN)) * plotW;
const yOf = (v) => PAD.top + (1 - (v - Y_MIN) / (Y_MAX - Y_MIN)) * plotH;

const KIND = {
  "LRU": "baseline",
  "LFU": "baseline",
  "Adaptive-RL": "learned",
  "AS-RL": "learned",
  "Score-only (size blind)": "control",
  "Score-only/size^0.5": "sizeaware",
  "Score-only/size^1": "sizeaware",
  "GreedyDual-Size(unit)": "sizeaware",
  "GreedyDual-Size(size)": "sizeaware",
};

const COLOR = {
  baseline: "var(--ink-3)",
  learned: "var(--s-rl)",
  control: "var(--s-ctrl)",
  sizeaware: "var(--s-asrl)",
  opt: "var(--ink-2)",
};

const SHORT = (n) =>
  n.replace("Score-only", "Score").replace("GreedyDual-Size", "GDS");

const LABEL_GAP = 21;

// Several policies land almost on top of each other, so labels are parked in a
// column on the right and pushed apart, with a leader line back to the dot.
const POINTS = (() => {
  const pts = Object.entries(row.policies).map(([name, st]) => ({
    name,
    short: SHORT(name),
    kind: KIND[name] ?? "baseline",
    x: st.object_hit_rate,
    y: st.byte_hit_rate,
    resident: st.objects_resident,
  }));
  const sorted = [...pts].sort((a, b) => yOf(a.y) - yOf(b.y));
  sorted.forEach((p, i) => {
    const ideal = yOf(p.y);
    p.labelY = i === 0 ? ideal : Math.max(ideal, sorted[i - 1].labelY + LABEL_GAP);
  });
  const overflow = sorted[sorted.length - 1].labelY - (H - PAD.bottom);
  if (overflow > 0) sorted.forEach((p) => (p.labelY -= overflow));
  return pts;
})();

const LEGEND = [
  { kind: "baseline", label: "Classical" },
  { kind: "learned", label: "Learned" },
  { kind: "control", label: "No learning" },
  { kind: "sizeaware", label: "Size aware" },
];

const ticks = (lo, hi, step) => {
  const out = [];
  for (let v = lo; v <= hi + 1e-9; v += step) out.push(Number(v.toFixed(4)));
  return out;
};

export function SizeTradeoff() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(null);

  return (
    <figure className="m-0">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full min-w-[30rem]"
          role="img"
          aria-label={`Object hit rate against byte hit rate for each policy with variable object sizes on seed ${SEED}. Size-aware policies reach the highest object hit rate. The offline approximation reaches the highest byte hit rate.`}
        >
          {ticks(Math.ceil(X_MIN * 20) / 20, X_MAX, 0.05).map((t) => (
            <g key={`x${t}`}>
              <line
                x1={xOf(t)}
                x2={xOf(t)}
                y1={PAD.top}
                y2={PAD.top + plotH}
                stroke="var(--line)"
              />
              <text
                x={xOf(t)}
                y={H - 28}
                textAnchor="middle"
                className="tnum"
                fill="var(--ink-3)"
                fontSize={12}
              >
                {(t * 100).toFixed(0)}%
              </text>
            </g>
          ))}
          {ticks(Math.ceil(Y_MIN * 20) / 20, Y_MAX, 0.05).map((t) => (
            <g key={`y${t}`}>
              <line
                x1={PAD.left}
                x2={PAD.left + plotW}
                y1={yOf(t)}
                y2={yOf(t)}
                stroke="var(--line)"
              />
              <text
                x={PAD.left - 10}
                y={yOf(t)}
                textAnchor="end"
                dominantBaseline="middle"
                className="tnum"
                fill="var(--ink-3)"
                fontSize={12}
              >
                {(t * 100).toFixed(0)}%
              </text>
            </g>
          ))}

          <text
            x={PAD.left + plotW / 2}
            y={H - 6}
            textAnchor="middle"
            fill="var(--ink-2)"
            fontSize={12.5}
          >
            object hit rate, what a request feels
          </text>
          <text
            x={14}
            y={PAD.top + plotH / 2}
            textAnchor="middle"
            fill="var(--ink-2)"
            fontSize={12.5}
            transform={`rotate(-90 14 ${PAD.top + plotH / 2})`}
          >
            byte hit rate, what the bill feels
          </text>

          {/* Offline reference, drawn as crosshairs rather than a point so it
              never reads as just another policy. */}
          <g>
            <line
              x1={PAD.left}
              x2={PAD.left + plotW}
              y1={yOf(row.opt_approx.byte_hit_rate)}
              y2={yOf(row.opt_approx.byte_hit_rate)}
              stroke={COLOR.opt}
              strokeWidth={1.25}
              strokeDasharray="5 4"
            />
            <text
              x={PAD.left + plotW - 4}
              y={yOf(row.opt_approx.byte_hit_rate) - 8}
              textAnchor="end"
              fill="var(--ink-2)"
              fontSize={11.5}
            >
              offline approximation, {(row.opt_approx.byte_hit_rate * 100).toFixed(1)}% bytes
            </text>
          </g>

          {POINTS.map((p, i) => {
            const dim = active !== null && active !== p.name;
            return (
              <motion.g
                key={p.name}
                style={{ opacity: dim ? 0.25 : 1, cursor: "default" }}
                onMouseEnter={() => setActive(p.name)}
                onMouseLeave={() => setActive(null)}
                initial={reduce ? false : { opacity: 0 }}
                whileInView={{ opacity: dim ? 0.25 : 1 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.5, delay: 0.05 * i }}
              >
                <circle
                  cx={xOf(p.x)}
                  cy={yOf(p.y)}
                  r={6}
                  fill={COLOR[p.kind]}
                  stroke="var(--bg)"
                  strokeWidth={2}
                />
                <path
                  d={`M${xOf(p.x) + 7},${yOf(p.y)} L${PAD.left + plotW + 10},${p.labelY} L${PAD.left + plotW + 18},${p.labelY}`}
                  fill="none"
                  stroke={COLOR[p.kind]}
                  strokeWidth={1}
                  opacity={0.45}
                />
                <text
                  x={PAD.left + plotW + 23}
                  y={p.labelY + 4}
                  fill="var(--ink)"
                  fontSize={11.5}
                >
                  {p.short}
                </text>
              </motion.g>
            );
          })}
        </svg>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
        {LEGEND.map((l) => (
          <span key={l.kind} className="flex items-center gap-2 text-sm text-ink-2">
            <span
              aria-hidden
              className="size-2.5 rounded-full"
              style={{ background: COLOR[l.kind] }}
            />
            {l.label}
          </span>
        ))}
        <span className="ml-auto text-xs text-ink-3">
          seed {SEED} &middot; cache {(row.capacity_bytes / 1e6).toFixed(1)} MB
        </span>
      </div>

      <figcaption className="mt-4 max-w-[70ch] text-sm leading-relaxed text-ink-3">
        Up and to the right is better, but nothing sits there. Policies that
        favour small objects serve far more requests and fewer bytes. The
        offline reference is an approximation, not a true optimum: optimal
        caching with variable object sizes is NP-hard, so a real policy can beat
        it on one axis.
      </figcaption>
    </figure>
  );
}
