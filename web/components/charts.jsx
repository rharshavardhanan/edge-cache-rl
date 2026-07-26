"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { MEANS, RUNS, WORKLOAD, CONFIG } from "@/lib/data";

const EASE = [0.16, 1, 0.3, 1];

const LAT = [
  { label: "LFU", value: MEANS.lfu.latency, color: "var(--s-lfu)" },
  { label: "LRU", value: MEANS.lru.latency, color: "var(--s-lru)" },
  {
    label: "Adaptive-RL",
    value: MEANS.adaptiveRl.latency,
    color: "var(--s-rl)",
    emphasis: true,
  },
];

export function LatencyScale() {
  const reduce = useReducedMotion();
  const lo = CONFIG.hitLatencyMs;
  const hi = CONFIG.missLatencyMs;
  const posOf = (v) => ((v - lo) / (hi - lo)) * 100;

  return (
    <div className="w-full">
      <div className="relative">
        {}
        <div className="h-px w-full bg-line-strong" />
        <div className="mt-2 flex justify-between text-xs text-ink-3">
          <span className="tnum">{lo} ms, every hit</span>
          <span className="tnum">{hi} ms, every miss</span>
        </div>

        {}
        <div className="mt-7 flex flex-col gap-4">
          {LAT.map((d, i) => (
            <div key={d.label} className="relative h-9">
              <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line" />
              <motion.div
                className="absolute top-1/2 flex -translate-y-1/2 items-center gap-2.5"
                style={{ left: `${posOf(d.value)}%` }}
                initial={reduce ? false : { opacity: 0, x: 18 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ duration: 0.75, delay: i * 0.1, ease: EASE }}
              >
                <span
                  className="size-3.5 shrink-0 rounded-full ring-2 ring-bg"
                  style={{ background: d.color }}
                />
                <span
                  className={`whitespace-nowrap text-sm ${
                    d.emphasis ? "font-semibold text-ink" : "text-ink-2"
                  }`}
                >
                  {d.label}{" "}
                  <span className="tnum text-ink-3">
                    {d.value.toFixed(1)} ms
                  </span>
                </span>
              </motion.div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WorkloadBar() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(null);
  const total = WORKLOAD.reduce((a, w) => a + w.pct, 0);

  const steps = ["#21c98d", "#1ba876", "#16875f", "#116448", "#0c4331"];

  return (
    <div className="w-full">
      <div className="flex h-14 w-full gap-[2px] overflow-hidden rounded-xl">
        {WORKLOAD.map((w, i) => (
          <motion.button
            key={w.id}
            type="button"
            aria-label={`${w.label}, ${w.pct.toFixed(2)} percent of requests`}
            onMouseEnter={() => setActive(w.id)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(w.id)}
            onBlur={() => setActive(null)}
            className="h-full min-w-[3px] cursor-default outline-none"
            style={{ background: steps[i] }}
            initial={reduce ? false : { flexGrow: 0 }}
            whileInView={{ flexGrow: w.pct / total }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 1, delay: 0.06 * i, ease: EASE }}
          />
        ))}
      </div>

      <dl className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {WORKLOAD.map((w, i) => (
          <div
            key={w.id}
            className={`border-t pt-3 transition-colors duration-200 ${
              active === w.id ? "border-accent" : "border-line"
            }`}
          >
            <dt className="flex items-baseline gap-2">
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: steps[i] }}
              />
              <span className="text-sm font-medium text-ink">{w.label}</span>
              <span className="tnum ml-auto text-sm text-ink-2">
                {w.pct.toFixed(2)}%
              </span>
            </dt>
            <dd className="mt-1.5 text-[0.82rem] leading-relaxed text-ink-3">
              IDs {w.idRange}. {w.blurb}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const fmtPct = (x) => `${(x * 100).toFixed(2)}%`;

const TABLE_ROWS = [
  { key: "lru", label: "LRU", color: "var(--s-lru)" },
  { key: "lfu", label: "LFU", color: "var(--s-lfu)" },
  {
    key: "adaptiveRl",
    label: "Adaptive-RL",
    color: "var(--s-rl)",
    emphasis: true,
  },
];

export function SeedTable() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] border-collapse text-sm">
        <caption className="sr-only">
          Hit rate and average latency for each policy on each random seed
        </caption>
        <thead>
          <tr className="border-b border-line-strong text-left">
            <th scope="col" className="py-3 pr-4 font-medium text-ink-2">
              Policy
            </th>
            {RUNS.map((r) => (
              <th
                key={r.seed}
                scope="col"
                className="py-3 pr-4 text-right font-medium text-ink-2"
              >
                Seed {r.seed}
              </th>
            ))}
            <th scope="col" className="py-3 text-right font-medium text-ink-2">
              Mean
            </th>
          </tr>
        </thead>
        <tbody>
          {TABLE_ROWS.map((row) => (
            <tr key={row.key} className="border-b border-line">
              <th
                scope="row"
                className={`py-3 pr-4 text-left font-normal ${
                  row.emphasis ? "font-semibold text-ink" : "text-ink-2"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: row.color }}
                  />
                  {row.label}
                </span>
              </th>
              {RUNS.map((r) => (
                <td
                  key={r.seed}
                  className="tnum py-3 pr-4 text-right text-ink-2"
                >
                  {fmtPct(r[row.key].hitRate)}
                </td>
              ))}
              <td
                className={`tnum py-3 text-right ${
                  row.emphasis ? "font-semibold text-ink" : "text-ink-2"
                }`}
              >
                {fmtPct(MEANS[row.key].hitRate)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
