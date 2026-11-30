"use client";

/* ─────────────────────────────────────────────
   CLEARBOT — AnimatedNumber
   Counts smoothly to `value` with a spring.
   Renders the final value on the server so the
   number is correct even before hydration.
   ───────────────────────────────────────────── */

import { useEffect } from "react";
import { motion, useSpring, useTransform } from "motion/react";

interface AnimatedNumberProps {
  value: number;
  className?: string;
  /** Appended after the number, e.g. "%". */
  suffix?: string;
}

export function AnimatedNumber({ value, className, suffix = "" }: AnimatedNumberProps) {
  const spring = useSpring(value, { stiffness: 120, damping: 22 });
  const text = useTransform(spring, (v) => `${Math.round(v)}${suffix}`);

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  return (
    <motion.span className={`tabular-nums ${className ?? ""}`}>{text}</motion.span>
  );
}
