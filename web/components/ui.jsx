"use client";

import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import { useEffect, useRef } from "react";

const EASE = [0.16, 1, 0.3, 1];

export function Reveal({ children, delay = 0, className = "", as = "div" }) {
  const reduce = useReducedMotion();
  const M = motion[as];
  return (
    <M
      data-reveal=""
      className={className}
      initial={reduce ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      // "some" and not a fraction: Reveal wraps blocks of any height, and a
      // fractional amount is unreachable once the block is taller than
      // 1/amount viewports. The limits column hit exactly that and never
      // appeared on mobile.
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      {children}
    </M>
  );
}

export function Counter({
  to,
  decimals = 1,
  suffix = "",
  prefix = "",
  duration = 1.5,
  className = "",
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      mv.set(to);
      return;
    }
    const controls = animate(mv, to, { duration, ease: EASE });
    return () => controls.stop();
  }, [inView, to, duration, reduce, mv]);

  useEffect(() => {
    const unsub = mv.on("change", (v) => {
      if (ref.current) {
        ref.current.textContent = `${prefix}${v.toFixed(decimals)}${suffix}`;
      }
    });
    return unsub;
  }, [mv, decimals, prefix, suffix]);

  return (
    <span ref={ref} className={`tnum ${className}`}>
      {`${prefix}${(0).toFixed(decimals)}${suffix}`}
    </span>
  );
}

export function Meter({
  label,
  value,
  max,
  color,
  display,
  emphasis = false,
  delay = 0,
  footnote,
}) {
  const reduce = useReducedMotion();
  const width = `${Math.min(100, (value / max) * 100)}%`;

  return (
    <div className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[minmax(0,10rem)_1fr_auto] sm:gap-x-5">
      <div className="min-w-0">
        <div
          className={`truncate text-[0.9rem] sm:text-base ${
            emphasis ? "font-semibold text-ink" : "text-ink-2"
          }`}
        >
          {label}
        </div>
        {footnote ? (
          <div className="truncate text-[0.7rem] text-ink-3">{footnote}</div>
        ) : null}
      </div>

      <div className="h-3 min-w-0 sm:h-3.5">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          initial={reduce ? false : { width: 0 }}
          whileInView={{ width }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 1.1, delay, ease: EASE }}
        />
      </div>

      <div
        className={`tnum text-right text-[0.95rem] tabular-nums sm:text-lg ${
          emphasis ? "font-semibold text-ink" : "text-ink-2"
        }`}
      >
        {display}
      </div>
    </div>
  );
}

export function ScrollRule() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    restDelta: 0.001,
  });

  if (reduce) return null;

  return (
    <motion.div
      aria-hidden
      className="motion-only fixed inset-x-0 top-0 z-50 h-px origin-left bg-accent"
      style={{ scaleX }}
    />
  );
}
