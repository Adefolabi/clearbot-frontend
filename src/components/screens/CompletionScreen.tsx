"use client";

/* ─────────────────────────────────────────────
   CLEARBOT — CompletionScreen component
   The payoff screen: a drawn check mark with a
   soft ring pulse, staggered summary stats, and
   a clear list of any courses that still need a
   manual assessment.
   ───────────────────────────────────────────── */

import { motion } from "motion/react";
import { AlertTriangle, ExternalLink, Link2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { useSession } from "@/hooks/useSession";
import { AnimatedNumber } from "@/components/motion/AnimatedNumber";
import { Stagger, StaggerItem } from "@/components/motion/Reveal";

const BOWEN_PORTAL = "https://bowenstudent.bowen.edu.ng/v2/dashboard2.php";
const EASE = [0.22, 1, 0.36, 1] as const;

function formatTimeTaken(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function SuccessMark({ warning }: { warning: boolean }) {
  const color = warning ? "var(--warning)" : "var(--success)";
  return (
    <div className="relative flex size-[104px] items-center justify-center">
      {/* Expanding halo */}
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 rounded-full"
        style={{ background: color, opacity: 0.12 }}
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: [0.4, 1.25, 1], opacity: [0, 0.18, 0.12] }}
        transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
      />
      <svg width="88" height="88" viewBox="0 0 88 88" fill="none" aria-hidden="true" className="relative">
        <motion.circle
          cx="44"
          cy="44"
          r="40"
          stroke={color}
          strokeWidth="3"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, ease: EASE }}
        />
        <motion.path
          d={warning ? "M44 26 L44 50 M44 60 L44 61" : "M27 45 L39 57 L62 32"}
          stroke={color}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, ease: EASE, delay: 0.55 }}
        />
      </svg>
    </div>
  );
}

function StatCard({ value, label, tone, text }: { value?: number; text?: string; label: string; tone: string }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-1 rounded-[16px] border border-cb-border bg-cb-surface px-3 py-3.5">
      {value !== undefined ? (
        <AnimatedNumber value={value} className="font-display text-[24px] font-semibold leading-none" />
      ) : (
        <span className="font-display text-[22px] font-semibold leading-none tabular-nums">{text}</span>
      )}
      <span className="font-body text-[11px] font-semibold uppercase tracking-[0.08em] text-cb-muted">{label}</span>
      <span aria-hidden="true" className="mt-0.5 h-[3px] w-5 rounded-full" style={{ background: tone }} />
    </div>
  );
}

export function CompletionScreen() {
  const { session } = useSession();
  const { addToast } = useToast();
  const summary = session.completionSummary;
  const failedCourses = session.failedCourses ?? [];
  const hasFailed = failedCourses.length > 0;

  async function handleSaveLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      addToast("Link copied. Use it again next semester.", "success");
    } catch {
      addToast("Couldn't copy the link — please copy the address bar instead.", "warning");
    }
  }

  return (
    <div className="flex flex-col items-center px-6 pb-12 pt-10 text-center">
      <SuccessMark warning={hasFailed} />

      <Stagger className="flex w-full flex-col items-center" delay={0.7} gap={0.09}>
        <StaggerItem className="mt-6">
          <h1 className="font-display text-[36px] font-semibold leading-[1.1] tracking-[-0.02em] text-cb-primary">
            {hasFailed ? "Almost done" : "All done"}
          </h1>
          <p className="mx-auto mt-2 max-w-[360px] font-body text-[15px] leading-[1.5] text-cb-secondary">
            {hasFailed
              ? `${summary?.completed ?? 0} courses assessed. ${failedCourses.length} still need a manual assessment.`
              : "Every lecturer assessment is complete. You can now apply for clearance on SSHUB."}
          </p>
        </StaggerItem>

        {summary && (
          <StaggerItem className="mt-7 flex w-full gap-3">
            <StatCard value={summary.completed} label="Assessed" tone="var(--success)" />
            {summary.skipped > 0 && <StatCard value={summary.skipped} label="Skipped" tone="var(--text-muted)" />}
            {summary.failed > 0 && <StatCard value={summary.failed} label="Failed" tone="var(--error)" />}
            {summary.timeTaken !== undefined && (
              <StatCard text={formatTimeTaken(summary.timeTaken)} label="Time" tone="var(--accent-blue)" />
            )}
          </StaggerItem>
        )}

        {hasFailed && (
          <StaggerItem className="mt-5 w-full">
            <div className="rounded-[16px] border border-cb-border bg-cb-surface p-4 text-left">
              <div className="mb-3 flex items-center gap-2">
                <AlertTriangle size={15} aria-hidden="true" style={{ color: "var(--warning)", flexShrink: 0 }} />
                <p className="font-body text-[13px] font-semibold text-cb-primary">
                  Assess these on SSHUB before applying for clearance
                </p>
              </div>
              <ul className="flex flex-wrap gap-2">
                {failedCourses.map((code) => (
                  <li
                    key={code}
                    className="inline-flex items-center gap-1.5 rounded-md border border-cb-border bg-cb-base px-2 py-1 font-mono text-[12px] text-cb-primary"
                  >
                    <XCircle size={12} aria-hidden="true" style={{ color: "var(--error)" }} />
                    {code}
                  </li>
                ))}
              </ul>
            </div>
          </StaggerItem>
        )}

        <StaggerItem className="mt-8 flex w-full flex-col gap-3">
          <Button
            variant="primary"
            fullWidth
            onClick={() => window.open(BOWEN_PORTAL, "_blank", "noopener,noreferrer")}
            aria-label="Open Bowen student portal dashboard"
          >
            {hasFailed ? "Open SSHUB" : "Print my clearance"}
            <ExternalLink size={16} aria-hidden="true" />
          </Button>
          <Button variant="secondary" fullWidth onClick={handleSaveLink} aria-label="Copy CLEARBOT link for next semester">
            <Link2 size={16} aria-hidden="true" />
            Save this link for next semester
          </Button>
        </StaggerItem>
      </Stagger>
    </div>
  );
}
