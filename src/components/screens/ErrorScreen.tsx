"use client";

/* ─────────────────────────────────────────────
   CLEARBOT — ErrorScreen component
   Screen 4c: Shown when the bot hits a fatal error.
   Reassures the student their payment is valid,
   shows which course failed and how many completed,
   and offers a one-click retry (re-calls the start
   assessment API with the same session data).
   ───────────────────────────────────────────── */

import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { RefreshCw } from "lucide-react";
import { stripEmoji } from "@/lib/logFormat";
import { Button } from "@/components/ui/Button";
import { useSession } from "@/hooks/useSession";
import { RunStoppedNotice, stoppedMidway } from "@/components/ui/RunStoppedNotice";

// Fix 8: empty string hides the link until a real number is configured
const WHATSAPP_NUMBER = ""; // set to your real WhatsApp number (e.g. "2348012345678")

export function ErrorScreen() {
  const router = useRouter();
  const { session, setSession } = useSession();

  const errorDetails = session.errorDetails;
  const matricNumber = session.matricNumber ?? "";
  const paymentRef   = session.paymentRef   ?? "";

  const whatsappText = encodeURIComponent(
    `Hi, my bot run failed. Matric: ${matricNumber}. Payment ref: ${paymentRef}.`,
  );

  function handleRetry() {
    // The portal password is never stored after first use — it must be re-entered.
    // Keep paymentRef in session so the login form skips payment on resubmit.
    // Clear only the stale job data.
    setSession({
      jobId:             undefined,
      jobStartedAt:      undefined,
      errorDetails:      undefined,
      completionSummary: undefined,
      failedCourses:     undefined,
    });
    router.push("/login");
  }

  return (
    <div className="px-6 pb-12 flex flex-col">
      {/* ── Retry icon ────────────────────────────── */}
      <motion.div
        className="mt-10 mb-6 flex size-16 items-center justify-center rounded-full bg-cb-green-dim"
        initial={{ scale: 0.6, opacity: 0, rotate: -90 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 18 }}
      >
        <RefreshCw size={28} aria-hidden="true" style={{ color: "var(--accent-blue)" }} />
      </motion.div>

      {/* ── Heading ───────────────────────────────── */}
      <h1
        className="font-display font-semibold text-cb-primary"
        style={{ fontSize: "28px" }}
      >
        {errorDetails && stoppedMidway(errorDetails.completedBefore, errorDetails.totalCourses)
          ? "Your run stopped partway"
          : "Your run stopped"}
      </h1>

      {/* ── Reassurance + retry notice ────────────── */}
      <RunStoppedNotice
        completedBefore={errorDetails?.completedBefore ?? 0}
        totalCourses={errorDetails?.totalCourses ?? 0}
      />

      {/* ── Error context ─────────────────────────── */}
      {errorDetails && (
        <div
          className="mt-6 rounded-[12px] border border-cb-border bg-cb-surface p-4 flex flex-col gap-2"
        >
          {errorDetails.courseCode && (
            <p className="font-body text-[13px] text-cb-secondary">
              <span className="text-cb-primary font-medium">Failed at: </span>
              {errorDetails.courseCode}
              {errorDetails.courseName ? ` — ${errorDetails.courseName}` : ""}
            </p>
          )}
          <p className="font-body text-[13px] text-cb-secondary">
            <span className="text-cb-primary font-medium">Progress: </span>
            {errorDetails.completedBefore} of {errorDetails.totalCourses} courses
            completed before it stopped
          </p>
          <p className="font-body text-[12px] mt-1 leading-snug text-cb-muted">
            Details: {stripEmoji(errorDetails.message)}
          </p>
        </div>
      )}

      {/* ── Retry CTA ─────────────────────────────── */}
      <div className="mt-8 flex flex-col gap-3">
        <Button
          variant="primary"
          fullWidth
          onClick={handleRetry}
          aria-label="Retry assessment at no extra charge"
          withArrow
        >
          Re-enter password to retry
        </Button>

        {/* Fix 8: only render when a real number is configured */}
        {WHATSAPP_NUMBER && (
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center font-body text-[14px] text-cb-blue hover:underline min-h-[44px]"
          >
            Contact support on WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}
