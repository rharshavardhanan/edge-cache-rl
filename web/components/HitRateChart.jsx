"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import series from "@/lib/timeseries.json";
import findings from "@/lib/findings.json";

const W = 1000;
const H = 420;
const PAD = { top: 24, right: 132, bottom: 44, left: 52 };

const SERIES = [
  { key: "LRU", color: "var(--s-lru)" },
  { key: "LFU", color: "var(--s-lfu)" },
  { key: "Adaptive-RL", color: "var(--s-rl)" },
  { key: "AS-RL", color: "var(--s-asrl)", emphasis: true },
  { key: "Score-only", color: "var(--s-ctrl)", control: true },
];

const data = series.series;

const windowSize = series.config.window_size;
const pointCount = data.LRU.hit_rate_history.length;
const totalRequests = series.config.total_requests;

const OPT = findings.beladyOptimal["42"];
const Y_MAX = 0.6;
const plotW = W - PAD.left - PAD.right;
const plotH = H - PAD.top - PAD.bottom;

const xOf = (i) => PAD.left + (i / (pointCount - 1)) * plotW;
const yOf = (v) => PAD.top + (1 - v / Y_MAX) * plotH;

const pathFor = (values) =>
  values.map((v, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(2)},${yOf(v).toFixed(2)}`).join(" ");

const Y_TICKS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
const X_TICKS = [0, 30, 60, 90, 120, 149];

const LABEL_GAP = 34;

const LABELS = (() => {
  const rows = SERIES.map((s) => ({
    ...s,
    value: data[s.key].final_hit_rate,
    ideal: yOf(data[s.key].final_hit_rate),
  })).sort((a, b) => a.ideal - b.ideal);

  rows.forEach((r, i) => {
    r.y = i === 0 ? r.ideal : Math.max(r.ideal, rows[i - 1].y + LABEL_GAP);
  });

  const overflow = rows[rows.length - 1].y - (H - 12);
  if (overflow > 0) rows.forEach((r) => (r.y -= overflow));

  return rows;
})();

export function HitRateChart() {
  const reduce = useReducedMotion();
  const clipId = useId();
  const [hover, setHover] = useState(null);
  const [focused, setFocused] = useState(null);

  const hoverIndex = hover;

  return (
    <figure className="m-0">
      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full min-w-[36rem]"
          role="img"
          aria-label="Cumulative cache hit rate against number of requests on seed 42, with Belady's optimal at 56.7 percent drawn as a ceiling. AS-RL finishes at 44.3 percent, Adaptive-RL at 44.1, the no-learning Score-only control at 43.9, LRU at 35.2 and LFU at 31.4."
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <clipPath id={clipId}>
              <rect
                x={PAD.left}
                y={PAD.top}
                width={plotW}
                height={plotH}
              />
            </clipPath>
          </defs>

          {}
          {Y_TICKS.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={PAD.left + plotW}
                y1={yOf(t)}
                y2={yOf(t)}
                stroke="var(--line)"
                strokeWidth={1}
              />
              <text
                x={PAD.left - 12}
                y={yOf(t)}
                textAnchor="end"
                dominantBaseline="middle"
                className="tnum"
                fill="var(--ink-3)"
                fontSize={13}
              >
                {(t * 100).toFixed(0)}%
              </text>
            </g>
          ))}

          {X_TICKS.map((i) => (
            <text
              key={i}
              x={xOf(i)}
              y={H - 14}
              textAnchor="middle"
              className="tnum"
              fill="var(--ink-3)"
              fontSize={13}
            >
              {(((i + 1) * windowSize) / 1000).toFixed(0)}k
            </text>
          ))}

          {}
          <g>
            <line
              x1={PAD.left}
              x2={PAD.left + plotW}
              y1={yOf(OPT)}
              y2={yOf(OPT)}
              stroke="var(--ink-3)"
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            <text
              x={PAD.left + 8}
              y={yOf(OPT) - 9}
              fill="var(--ink-2)"
              fontSize={12.5}
              fontWeight={550}
            >
              Belady optimal, {(OPT * 100).toFixed(1)}%
            </text>
            <text
              x={PAD.left + 8}
              y={yOf(OPT) + 15}
              fill="var(--ink-3)"
              fontSize={11.5}
            >
              nothing can do better on this trace
            </text>
          </g>

          <g clipPath={`url(#${clipId})`}>
            {SERIES.map((s, si) => {
              const dimmed = focused !== null && focused !== s.key;
              return (
                <motion.path
                  key={s.key}
                  d={pathFor(data[s.key].hit_rate_history)}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.emphasis ? 2.75 : 2}
                  strokeDasharray={s.control ? "5 3" : undefined}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ opacity: dimmed ? 0.22 : 1 }}
                  initial={reduce ? false : { pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{
                    duration: 1.5,
                    delay: 0.1 + si * 0.12,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                />
              );
            })}
          </g>

          {LABELS.map((s) => {
            const dim = focused !== null && focused !== s.key;
            const x = PAD.left + plotW;
            return (
              <g key={s.key} style={{ opacity: dim ? 0.28 : 1 }}>
                <path
                  d={`M${x},${s.ideal} L${x + 9},${s.ideal} L${x + 17},${s.y} L${x + 22},${s.y}`}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={1.25}
                  opacity={0.55}
                />
                <text
                  x={x + 28}
                  y={s.y - 6}
                  dominantBaseline="middle"
                  fill="var(--ink)"
                  fontSize={13}
                  fontWeight={s.emphasis ? 650 : 450}
                >
                  {s.key}
                </text>
                <text
                  x={x + 28}
                  y={s.y + 10}
                  dominantBaseline="middle"
                  className="tnum"
                  fill="var(--ink-3)"
                  fontSize={12}
                >
                  {(s.value * 100).toFixed(1)}%
                </text>
              </g>
            );
          })}

          {}
          {hoverIndex !== null ? (
            <g pointerEvents="none">
              <line
                x1={xOf(hoverIndex)}
                x2={xOf(hoverIndex)}
                y1={PAD.top}
                y2={PAD.top + plotH}
                stroke="var(--line-strong)"
                strokeWidth={1}
              />
              {SERIES.map((s) => (
                <circle
                  key={s.key}
                  cx={xOf(hoverIndex)}
                  cy={yOf(data[s.key].hit_rate_history[hoverIndex])}
                  r={4.5}
                  fill={s.color}
                  stroke="var(--bg)"
                  strokeWidth={2}
                />
              ))}
            </g>
          ) : null}

          {}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={plotW}
            height={plotH}
            fill="transparent"
            onMouseMove={(e) => {
              const svg = e.currentTarget.ownerSVGElement;
              if (!svg) return;
              const rect = svg.getBoundingClientRect();
              const rel = ((e.clientX - rect.left) / rect.width) * W;
              const i = Math.round(((rel - PAD.left) / plotW) * (pointCount - 1));
              setHover(Math.max(0, Math.min(pointCount - 1, i)));
            }}
          />
        </svg>

        {}
        {hoverIndex !== null ? (
          <div
            className="pointer-events-none absolute top-2 rounded-xl border border-line bg-raised/95 px-4 py-3 shadow-lg backdrop-blur"
            style={{
              left: `min(calc(100% - 13rem), ${(xOf(hoverIndex) / W) * 100}%)`,
            }}
          >
            <p className="tnum text-[0.7rem] text-ink-3">
              after {((hoverIndex + 1) * windowSize).toLocaleString("en-US")}{" "}
              requests
            </p>
            <ul className="mt-2 flex flex-col gap-1">
              {[...SERIES]
                .sort(
                  (a, b) =>
                    data[b.key].hit_rate_history[hoverIndex] -
                    data[a.key].hit_rate_history[hoverIndex],
                )
                .map((s) => (
                  <li
                    key={s.key}
                    className="flex items-center gap-2 text-[0.78rem]"
                  >
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ background: s.color }}
                    />
                    <span className="text-ink-2">{s.key}</span>
                    <span className="tnum ml-auto pl-4 font-medium text-ink">
                      {(data[s.key].hit_rate_history[hoverIndex] * 100).toFixed(1)}%
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        ) : null}
      </div>

      {}
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
        {SERIES.map((s) => (
          <button
            key={s.key}
            type="button"
            onMouseEnter={() => setFocused(s.key)}
            onMouseLeave={() => setFocused(null)}
            onFocus={() => setFocused(s.key)}
            onBlur={() => setFocused(null)}
            className="flex items-center gap-2 text-sm text-ink-2 transition-colors duration-200 hover:text-ink"
          >
            <span
              aria-hidden
              className="h-0.5 w-5 rounded-full"
              style={{ background: s.color }}
            />
            {s.key}
          </button>
        ))}
        <p className="ml-auto text-xs text-ink-3">
          seed {series.config.seed} · {totalRequests.toLocaleString("en-US")}{" "}
          requests
        </p>
      </div>

      <figcaption className="mt-4 max-w-[70ch] text-sm leading-relaxed text-ink-3">
        Cumulative hit rate, so each point is the hit rate over everything seen
        so far rather than over the last window. That is why the lines flatten:
        by 100k requests a single window can barely move the average.
      </figcaption>
    </figure>
  );
}
