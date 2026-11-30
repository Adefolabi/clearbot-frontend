"use client";

/* ─────────────────────────────────────────────
   CLEARBOT — LogEntry component
   One row of the activity log: elapsed time,
   a status icon, an optional course badge and
   the cleaned message. Informational notices
   (e.g. lecturer not assigned) render as a calm
   note, never as an error.
   ───────────────────────────────────────────── */

import { RefObject } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  MinusCircle,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { LogEntry as LogEntryType, LogStatus } from "@/types";
import { getNoticeText } from "@/lib/logNotices";
import { formatElapsed, formatLogMessage } from "@/lib/logFormat";

interface LogEntryProps {
  entry: LogEntryType;
  /** Highlights the newest row. */
  isRecent: boolean;
  /** Timestamp of the first log, used to show elapsed time. */
  startedAt?: number;
  entryRef?: RefObject<HTMLLIElement>;
}

interface StatusLook {
  Icon: LucideIcon | null;
  color: string;
  label: string;
}

const LOOKS: Record<LogStatus, StatusLook> = {
  info:     { Icon: null,          color: "var(--text-muted)",     label: "Info" },
  running:  { Icon: Loader2,       color: "var(--accent-blue)",    label: "In progress" },
  success:  { Icon: CheckCircle2,  color: "var(--success)",        label: "Done" },
  complete: { Icon: CheckCircle2,  color: "var(--success)",        label: "Done" },
  skipped:  { Icon: MinusCircle,   color: "var(--text-secondary)", label: "Skipped" },
  error:    { Icon: AlertTriangle, color: "var(--warning)",        label: "Warning" },
  failed:   { Icon: XCircle,       color: "var(--error)",          label: "Failed" },
};

const rowMotion = {
  initial:    { opacity: 0, y: 6 },
  animate:    { opacity: 1, y: 0 },
  transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
} as const;

function Time({ entry, startedAt }: { entry: LogEntryType; startedAt?: number }) {
  return (
    <time
      className="w-[42px] shrink-0 pt-[1px] font-mono text-[11px] tabular-nums text-cb-muted"
      dateTime={new Date(entry.timestamp).toISOString()}
    >
      {startedAt !== undefined ? formatElapsed(entry.timestamp - startedAt) : ""}
    </time>
  );
}

function CourseBadge({ code }: { code: string }) {
  return (
    <span className="mr-2 inline-flex items-center rounded-md border border-cb-border bg-cb-base px-1.5 py-[1px] font-mono text-[11px] font-medium tracking-tight text-cb-primary">
      {code}
    </span>
  );
}

export function LogEntry({ entry, isRecent, startedAt, entryRef }: LogEntryProps) {
  const noticeText = getNoticeText(entry);

  // Informational notice: neutral note, never an error.
  if (noticeText) {
    return (
      <motion.li
        ref={entryRef}
        role="note"
        data-notice={entry.notice}
        className="mx-2 my-1 flex items-start gap-3 rounded-lg border border-cb-border px-3 py-2.5"
        style={{ background: "color-mix(in srgb, var(--accent-green-dim) 45%, transparent)" }}
        {...rowMotion}
      >
        <Time entry={entry} startedAt={startedAt} />
        <Info
          size={15}
          aria-hidden="true"
          className="mt-[1px] shrink-0"
          style={{ color: "var(--accent-blue)" }}
        />
        <p className="min-w-0 flex-1 font-body text-[13px] leading-[1.5] text-cb-secondary">
          {noticeText}
        </p>
      </motion.li>
    );
  }

  const status: LogStatus = entry.status ?? "info";
  const look = LOOKS[status] ?? LOOKS.info;
  const { Icon } = look;
  const message = formatLogMessage(entry.message, entry.courseCode);
  // Routine steps and skips read as secondary text; outcomes read as primary.
  const isQuiet = status === "info" || status === "skipped";

  return (
    <motion.li
      ref={entryRef}
      data-status={status}
      className={[
        "mx-2 flex items-start gap-3 rounded-lg px-3 py-2 transition-colors duration-300",
        isRecent ? "bg-cb-base" : "bg-transparent",
      ].join(" ")}
      {...rowMotion}
    >
      <Time entry={entry} startedAt={startedAt} />

      <span
        className="mt-[1px] flex size-[15px] shrink-0 items-center justify-center"
        style={{ color: look.color }}
        aria-hidden="true"
      >
        {Icon ? (
          <Icon size={15} strokeWidth={2.2} className={status === "running" ? "animate-spin" : ""} />
        ) : (
          <span className="size-[5px] rounded-full bg-current" />
        )}
      </span>
      <span className="sr-only">{look.label}: </span>

      <p className="min-w-0 flex-1 font-body text-[13px] leading-[1.5]">
        {entry.courseCode && <CourseBadge code={entry.courseCode} />}
        <span style={{ color: isQuiet ? "var(--text-secondary)" : "var(--text-primary)" }}>
          {message}
        </span>
      </p>
    </motion.li>
  );
}
