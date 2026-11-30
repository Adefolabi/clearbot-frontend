"use client";

/* ─────────────────────────────────────────────
   CLEARBOT — ProgressBar component
   Spring-animated fill with a soft moving sheen
   while work is still in progress.
   ───────────────────────────────────────────── */

import { motion } from "motion/react";

interface ProgressBarProps {
  completed: number;
  total: number;
  height?: number;
  /** Shows the moving sheen; turn off when the run is finished. */
  active?: boolean;
}

export function ProgressBar({ completed, total, height = 8, active = true }: ProgressBarProps) {
  const pct = total > 0 ? Math.min((completed / total) * 100, 100) : 0;

  return (
    <div
      role="progressbar"
      aria-valuenow={completed}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-label={`${completed} of ${total} courses processed`}
      className="relative w-full overflow-hidden rounded-full"
      style={{ height, background: "var(--accent-green-dim)" }}
    >
      <motion.div
        className="relative h-full overflow-hidden rounded-full bg-cb-green"
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ type: "spring", stiffness: 70, damping: 18 }}
      >
        {active && pct > 0 && pct < 100 && (
          <motion.span
            aria-hidden="true"
            className="absolute inset-y-0 w-1/3"
            style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)" }}
            initial={{ x: "-100%" }}
            animate={{ x: "300%" }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          />
        )}
      </motion.div>
    </div>
  );
}
