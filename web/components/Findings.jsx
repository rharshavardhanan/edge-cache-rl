"use client";

import { motion, useReducedMotion } from "motion/react";
import findings from "@/lib/findings.json";

const EASE = [0.16, 1, 0.3, 1];

const decayRows = Object.entries(findings.decaySweep)
  .map(([k, v]) => ({ decay: Number(k), hit: v }))
  .sort((a, b) => a.decay - b.decay);

const maxHit = Math.max(...decayRows.map((r) => r.hit));

export function DecaySweep() {
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-col gap-3">
      {decayRows.map((r, i) => {
        const best = r.hit === maxHit;
        const committed = r.decay === 20;
        return (
          <div
            key={r.decay}
            className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 sm:gap-5"
          >
            <div className="tnum text-right text-sm text-ink-2">
              {r.decay.toLocaleString("en-US")}
              {committed ? (
                <span className="ml-1.5 text-[0.65rem] text-ink-3">now</span>
              ) : null}
            </div>
            <div className="h-3 min-w-0">
              <motion.div
                className="h-full rounded-full"
                style={{
                  background: best ? "var(--s-rl)" : "var(--line-strong)",
                }}
                initial={reduce ? false : { width: 0 }}
                whileInView={{ width: `${(r.hit / 0.6) * 100}%` }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ duration: 1, delay: i * 0.07, ease: EASE }}
              />
            </div>
            <div
              className={`tnum w-16 text-right text-sm ${
                best ? "font-semibold text-ink" : "text-ink-2"
              }`}
            >
              {(r.hit * 100).toFixed(1)}%
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ScoreTermBars() {
  const a = findings.scoreAudit;
  const rows = [
    {
      label: "recency term",
      value: a.recency_term.median,
      note: "median, the term wR multiplies",
      dead: true,
    },
    {
      label: "frequency term",
      value: a.frequency_term.median,
      note: "median",
    },
    {
      label: "bonus term",
      value: a.bonus_term.mean,
      note: `mean when active, fires on ${a.bonus_term.pct_nonzero.toFixed(0)}% of items`,
    },
  ];
  const max = Math.max(...rows.map((r) => r.value));

  return (
    <div className="flex flex-col gap-6">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-sm font-medium text-ink">{r.label}</span>
            <span className="tnum text-sm text-ink-2">
              {r.value < 0.001 ? r.value.toExponential(1) : r.value.toFixed(2)}
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full rounded-full bg-line">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.max(0.4, (r.value / max) * 100)}%`,
                background: r.dead ? "var(--s-lfu)" : "var(--ink-3)",
              }}
            />
          </div>
          <p className="mt-1.5 text-xs text-ink-3">{r.note}</p>
        </div>
      ))}
    </div>
  );
}
