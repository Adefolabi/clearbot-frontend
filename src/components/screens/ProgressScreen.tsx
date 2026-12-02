"use client";

/* ─────────────────────────────────────────────
   CLEARBOT — ProgressScreen component
   Live, SSE-driven view of a bot run: progress
   ring, the step happening right now, course
   counters, a progress bar with an estimate, and
   the activity log. Auto-navigates to /done or
   /error when the run ends.
   ───────────────────────────────────────────── */

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { LogFeed } from "@/components/ui/LogFeed";
import { StickyFooter } from "@/components/layout/StickyFooter";
import { AnimatedNumber } from "@/components/motion/AnimatedNumber";
import { Stagger, StaggerItem } from "@/components/motion/Reveal";
import { useSSE } from "@/hooks/useSSE";
import { useSession } from "@/hooks/useSession";
import { formatLogMessage } from "@/lib/logFormat";
import { getNoticeText } from "@/lib/logNotices";
import { clearActiveJob } from "@/lib/activeJob";

// Observed average per course across live runs.
const AVG_TIME_SECONDS = 45;

function formatTime(seconds: number): string {
  if (seconds < 60) return `About ${Math.max(1, Math.ceil(seconds))}s left`;
  const m = Math.round(seconds / 60);
  return `About ${m} min left`;
}

function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-[16px] border border-cb-border bg-cb-surface px-4 py-3">
      <span className="font-body text-[11px] font-semibold uppercase tracking-[0.08em] text-cb-muted">
        {label}
      </span>
      <AnimatedNumber value={value} className="font-display text-[26px] font-semibold leading-none" />
      <span aria-hidden="true" className="mt-1 h-[3px] w-6 rounded-full" style={{ background: tone }} />
    </div>
  );
}

export function ProgressScreen() {
  const router = useRouter();
  const { session, setSession } = useSession();
  const jobId = session.jobId;

  const { logs, progress, status, completionSummary, fatalError, isReconnecting, failedCourses } =
    useSSE(jobId);

  const navigatedRef = useRef(false);

  function navigate(path: string) {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    clearActiveJob(); // the run has ended and its result is on screen
    router.push(path);
  }

  useEffect(() => {
    if (status === "complete" && completionSummary) {
      setSession({
        completionSummary: {
          ...completionSummary,
          timeTaken: session.jobStartedAt
            ? Math.round((Date.now() - session.jobStartedAt) / 1000)
            : undefined,
        },
        failedCourses: failedCourses.length > 0 ? failedCourses : undefined,
        // Run is finished: drop the payment ref so a new login in this tab must pay again.
        paymentRef: undefined,
        paymentEmail: undefined,
        paymentAmount: undefined,
      });
      const timer = setTimeout(() => navigate("/done"), 1200);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, completionSummary]);

  useEffect(() => {
    if (status === "error" && fatalError) {
      setSession({ errorDetails: fatalError });
      navigate("/error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, fatalError]);

  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "Are you sure? Your assessment will pause.";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  const { completed, skipped, total } = progress;
  const processed = completed + skipped;
  const remaining = Math.max(total - processed, 0);
  const isDone = status === "complete";
  const ringValue = total > 0 ? processed / total : isDone ? 1 : null;

  // What the bot is doing right now: the newest log, cleaned up.
  const latest = logs[logs.length - 1];
  const currentStep = isDone
    ? "All courses processed. Preparing your summary…"
    : latest
      ? getNoticeText(latest) ??
        [latest.courseCode, formatLogMessage(latest.message, latest.courseCode)].filter(Boolean).join(" · ")
      : "Starting a secure browser session…";

  const heading = isDone ? "Assessments complete" : total > 0 ? "Assessing your courses" : "Signing in to the portal";
  const connection = isReconnecting ? "reconnecting" : isDone ? "idle" : "live";

  return (
    <div className="px-6 pb-28 pt-6 lg:pt-10">
      <Stagger className="flex flex-col gap-5" gap={0.07}>
        {/* ── Header card ──────────────────────────── */}
        <StaggerItem>
          <div className="flex items-center gap-5 rounded-[24px] border border-cb-border bg-cb-surface p-5 shadow-card">
            <ProgressRing value={ringValue} size={92} />
            <div className="min-w-0 flex-1">
              <p className="font-body text-[11px] font-semibold uppercase tracking-[0.1em] text-cb-blue">
                {isReconnecting ? "Reconnecting" : isDone ? "Finished" : "In progress"}
              </p>
              <h1 className="mt-1 font-display text-[22px] font-semibold leading-tight tracking-[-0.02em] text-cb-primary">
                {heading}
              </h1>
              <div className="relative mt-1.5 min-h-[40px]" aria-live="polite">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={currentStep}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22 }}
                    className="line-clamp-2 font-body text-[13px] leading-[1.5] text-cb-secondary"
                  >
                    {isReconnecting
                      ? "Connection dropped. Your run keeps going on the server — reconnecting now."
                      : currentStep}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </StaggerItem>

        {/* ── Counters ─────────────────────────────── */}
        <StaggerItem>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Assessed" value={completed} tone="var(--success)" />
            <Stat label="Skipped" value={skipped} tone="var(--text-muted)" />
            <Stat label="Remaining" value={remaining} tone="var(--accent-green)" />
          </div>
        </StaggerItem>

        {/* ── Progress bar ─────────────────────────── */}
        <StaggerItem>
          <ProgressBar completed={processed} total={total} height={8} active={!isDone} />
          <div className="mt-2 flex items-baseline justify-between">
            <p className="font-body text-[13px] text-cb-secondary">
              {total > 0 ? (
                <>
                  <span className="font-semibold tabular-nums text-cb-primary">{processed}</span> of{" "}
                  <span className="tabular-nums">{total}</span> courses processed
                </>
              ) : (
                "Finding your registered courses…"
              )}
            </p>
            {remaining > 0 && !isDone && (
              <p className="font-body text-[12px] text-cb-muted">{formatTime(remaining * AVG_TIME_SECONDS)}</p>
            )}
          </div>
        </StaggerItem>

        {/* ── Activity log ─────────────────────────── */}
        <StaggerItem>
          <LogFeed logs={logs} connection={connection} />
        </StaggerItem>
      </Stagger>

      <StickyFooter />
    </div>
  );
}
