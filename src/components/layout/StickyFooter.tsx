"use client";

/* ─────────────────────────────────────────────
   CLEARBOT — StickyFooter layout component
   Fixed bottom bar on the /running screen asking
   the student to keep the tab open. Briefly shakes
   and turns red if they switch tabs mid-run.
   ───────────────────────────────────────────── */

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { MonitorSmartphone } from "lucide-react";

export function StickyFooter() {
  const [warned, setWarned] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.hidden) {
        setWarned(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setWarned(false), 2500);
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-4">
      <motion.div
        role="status"
        initial={{ y: 40, opacity: 0 }}
        animate={warned ? { y: 0, opacity: 1, x: [0, -6, 6, -4, 4, 0] } : { y: 0, opacity: 1, x: 0 }}
        transition={{ duration: 0.45 }}
        className="pointer-events-auto flex items-center gap-2.5 rounded-full border bg-cb-surface px-4 py-2.5 shadow-card"
        style={{ borderColor: warned ? "var(--error)" : "var(--border)" }}
      >
        <MonitorSmartphone
          size={15}
          aria-hidden="true"
          style={{ color: warned ? "var(--error)" : "var(--accent-blue)", flexShrink: 0 }}
        />
        <p className="font-body text-[13px] font-medium text-cb-primary">
          {warned ? "Please come back — keep this tab open" : "Keep this tab open until the run finishes"}
        </p>
      </motion.div>
    </div>
  );
}
