"use client";

/* ─────────────────────────────────────────────
   CLEARBOT — ProgressRing
   Circular progress with a spring-drawn arc and
   an animated percentage in the centre. While the
   total is still unknown it shows a slow spinner.
   ───────────────────────────────────────────── */

import { motion } from "motion/react";
import { AnimatedNumber } from "@/components/motion/AnimatedNumber";

interface ProgressRingProps {
  /** 0–1, or null while the course count is unknown. */
  value: number | null;
  size?: number;
  stroke?: number;
}

export function ProgressRing({ value, size = 96, stroke = 7 }: ProgressRingProps) {
  const r = (size - stroke) / 2;
  const c = size / 2;
  const indeterminate = value === null;
  const pct = indeterminate ? 0 : Math.round(Math.min(Math.max(value, 0), 1) * 100);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <motion.svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
        initial={{ rotate: -90 }}
        animate={indeterminate ? { rotate: [-90, 270] } : { rotate: -90 }}
        transition={indeterminate ? { duration: 1.4, repeat: Infinity, ease: "linear" } : { duration: 0.3 }}
      >
        <circle cx={c} cy={c} r={r} fill="none" stroke="var(--accent-green-dim)" strokeWidth={stroke} />
        <motion.circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke="var(--accent-green)"
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: indeterminate ? 0.2 : Math.max(pct / 100, 0.001) }}
          transition={{ type: "spring", stiffness: 60, damping: 16 }}
        />
      </motion.svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {indeterminate ? (
          <span className="font-body text-[11px] font-semibold uppercase tracking-[0.08em] text-cb-muted">
            Setup
          </span>
        ) : (
          <AnimatedNumber
            value={pct}
            suffix="%"
            className="font-display text-[24px] font-semibold tracking-[-0.02em] text-cb-primary"
          />
        )}
      </div>
    </div>
  );
}
