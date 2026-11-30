"use client";

/* ─────────────────────────────────────────────
   CLEARBOT — LogFeed component
   The activity log panel on the running screen.
   Header shows a live/reconnecting indicator and
   the event count. Auto-scrolls to the newest row
   unless the user has scrolled up, in which case
   a "Jump to latest" button appears.
   ───────────────────────────────────────────── */

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown } from "lucide-react";
import { LogEntry as LogEntryComponent } from "./LogEntry";
import type { LogEntry } from "@/types";

interface LogFeedProps {
  logs: LogEntry[];
  /** "live" while streaming, "reconnecting" while the stream recovers, "idle" otherwise. */
  connection?: "live" | "reconnecting" | "idle";
}

function LiveIndicator({ connection }: { connection: NonNullable<LogFeedProps["connection"]> }) {
  const color =
    connection === "live" ? "var(--success)" : connection === "reconnecting" ? "var(--warning)" : "var(--text-muted)";
  const label = connection === "live" ? "Live" : connection === "reconnecting" ? "Reconnecting" : "Idle";

  return (
    <span className="inline-flex items-center gap-1.5 font-body text-[12px] font-semibold" style={{ color }}>
      <span className="relative flex size-2">
        {connection !== "idle" && (
          <motion.span
            className="absolute inset-0 rounded-full"
            style={{ background: color }}
            animate={{ scale: [1, 2.4], opacity: [0.5, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <span className="relative size-2 rounded-full" style={{ background: color }} />
      </span>
      {label}
    </span>
  );
}

export function LogFeed({ logs, connection = "live" }: LogFeedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pinnedToBottom, setPinnedToBottom] = useState(true);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    setPinnedToBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 40);
  };

  const scrollToLatest = (behavior: ScrollBehavior = "smooth") => {
    const el = containerRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior });
  };

  // Follow new entries unless the user scrolled up to read.
  useEffect(() => {
    if (pinnedToBottom) scrollToLatest();
  }, [logs.length, pinnedToBottom]);

  const startedAt = logs[0]?.timestamp;

  return (
    <section
      aria-label="Activity log"
      className="relative overflow-hidden rounded-[20px] border border-cb-border bg-cb-surface shadow-card"
    >
      {/* ── Header ───────────────────────────────── */}
      <header className="flex items-center justify-between border-b border-cb-border px-5 py-3.5">
        <div className="flex items-center gap-3">
          <h2 className="font-body text-[14px] font-bold text-cb-primary">Activity</h2>
          <LiveIndicator connection={connection} />
        </div>
        <span className="font-body text-[12px] tabular-nums text-cb-muted">
          {logs.length} {logs.length === 1 ? "event" : "events"}
        </span>
      </header>

      {/* ── Body ─────────────────────────────────── */}
      {logs.length === 0 ? (
        <div className="flex flex-col gap-2.5 px-5 py-6" aria-live="polite">
          <p className="font-body text-[13px] text-cb-muted">Starting a secure browser session…</p>
          {[78, 62, 70].map((w, i) => (
            <div key={i} className="skeleton h-3" style={{ width: `${w}%` }} />
          ))}
        </div>
      ) : (
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="custom-scroll overflow-y-auto"
          style={{ maxHeight: "440px" }}
        >
          <ol className="flex flex-col gap-0.5 py-2" aria-live="polite" aria-relevant="additions">
            {logs.map((entry, idx) => (
              <LogEntryComponent
                key={entry.id}
                entry={entry}
                isRecent={idx === logs.length - 1}
                startedAt={startedAt}
              />
            ))}
          </ol>
        </div>
      )}

      {/* Soft fade so rows don't clip harshly under the header. */}
      {logs.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[49px] h-5"
          style={{ background: "linear-gradient(var(--bg-surface), transparent)" }}
        />
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
        <AnimatePresence>
          {!pinnedToBottom && logs.length > 0 && (
            <motion.button
              type="button"
              onClick={() => {
                setPinnedToBottom(true);
                scrollToLatest();
              }}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-cb-primary px-3.5 py-2 font-body text-[12px] font-semibold text-cb-on-accent shadow-lg"
            >
              <ArrowDown size={13} aria-hidden="true" />
              Jump to latest
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
