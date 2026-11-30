"use client";

/* ─────────────────────────────────────────────
   CLEARBOT — MotionProvider
   App-wide Motion config. reducedMotion="user"
   swaps transforms for instant changes when the
   OS asks for reduced motion.
   ───────────────────────────────────────────── */

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 260, damping: 30 }}>
      {children}
    </MotionConfig>
  );
}
