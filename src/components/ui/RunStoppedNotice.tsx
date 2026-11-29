/* ─────────────────────────────────────────────
   CLEARBOT — RunStoppedNotice component
   Calm, non-error note shown when a run stops
   before finishing. Tells the student not to
   panic, that finished courses are kept (the bot
   skips already-assessed courses on a re-run) and
   that retrying costs nothing.
   ───────────────────────────────────────────── */

interface RunStoppedNoticeProps {
  completedBefore: number;
  totalCourses: number;
}

/** True when some, but not all, courses were done before the run stopped. */
export function stoppedMidway(completedBefore: number, totalCourses: number): boolean {
  return completedBefore > 0 && completedBefore < totalCourses;
}

export function RunStoppedNotice({ completedBefore, totalCourses }: RunStoppedNoticeProps) {
  const midway = stoppedMidway(completedBefore, totalCourses);
  const courseWord = completedBefore === 1 ? "course" : "courses";

  return (
    <div
      role="status"
      className="mt-6 flex items-start gap-3 rounded-[12px] border border-cb-border bg-cb-elevated p-4"
    >
      <span
        aria-hidden="true"
        style={{ color: "var(--accent-blue)", fontSize: "16px", lineHeight: "20px" }}
      >
        ℹ
      </span>
      <div className="flex flex-col gap-1.5">
        <p className="font-body font-medium text-[14px] text-cb-primary">
          Don&apos;t panic. Nothing is lost.
        </p>
        <p className="font-body text-[13px] text-cb-secondary leading-relaxed">
          {midway
            ? `The ${completedBefore} ${courseWord} already done are saved and won't be redone. `
            : ""}
          Your ₦1,500 payment is still valid, so retrying costs nothing. Re-enter your
          portal password and the bot will{" "}
          {midway ? "pick up the remaining courses." : "start again."}
        </p>
      </div>
    </div>
  );
}
