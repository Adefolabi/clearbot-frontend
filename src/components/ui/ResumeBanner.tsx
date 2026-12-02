"use client";

/* Shown on the landing and login pages when this browser started a run earlier.
   Asks the server what happened to it and offers to reopen the live view (which
   replays the activity log and lands on the results). Renders nothing otherwise. */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Loader2, Info } from "lucide-react";
import { ApiError, getJobStatus } from "@/lib/api";
import { clearActiveJob, loadActiveJob, type ActiveJob } from "@/lib/activeJob";
import { useSession } from "@/hooks/useSession";

type View = "running" | "done" | "error" | "gone";

const COPY: Record<View, { title: string; body: string; action: string | null }> = {
  running: {
    title: "Your assessment is still running",
    body: "It keeps going on our servers while you're away. Reopen it to watch progress.",
    action: "Resume",
  },
  done: {
    title: "Your assessment finished",
    body: "All done while you were away. Open your summary.",
    action: "View results",
  },
  error: {
    title: "Your last run stopped early",
    body: "Open it to see what happened and try again. You won't be charged again.",
    action: "See details",
  },
  gone: {
    title: "We can't reopen your last run",
    body: "It may have been interrupted by a server update. If it didn't finish, just start again — you won't be charged again.",
    action: null,
  },
};

export function ResumeBanner({ className = "" }: { className?: string }) {
  const router = useRouter();
  const { setSession } = useSession();
  const [job, setJob] = useState<ActiveJob | null>(null);
  const [view, setView] = useState<View | null>(null);

  useEffect(() => {
    const stored = loadActiveJob();
    if (!stored) return;
    let alive = true;
    getJobStatus(stored.jobId)
      .then((s) => {
        if (!alive) return;
        setJob(stored);
        setView(s.status);
      })
      .catch((err) => {
        if (!alive) return;
        if (err instanceof ApiError && err.status === 404) {
          setJob(stored);
          setView("gone");
        }
        // Network trouble: stay silent and keep the saved run for next time.
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!job || !view) return null;
  const copy = COPY[view];
  const Icon = view === "running" ? Loader2 : view === "done" ? CheckCircle2 : view === "error" ? AlertTriangle : Info;
  const tone = view === "done" ? "var(--success)" : view === "error" ? "var(--error)" : "var(--accent-blue)";

  function resume() {
    if (!job) return;
    // The live view replays the run's log, then moves on to results or the error page.
    setSession({ matricNumber: job.matricNumber, jobId: job.jobId, jobStartedAt: job.startedAt });
    router.push("/running");
  }

  function dismiss() {
    clearActiveJob();
    setJob(null);
  }

  return (
    <div
      role="status"
      className={`flex w-full flex-col gap-3 rounded-[14px] border px-4 py-3.5 lg:max-w-[520px] ${className}`}
      style={{ borderColor: tone, background: `color-mix(in srgb, ${tone} 8%, var(--bg-surface))` }}
    >
      <div className="flex items-start gap-2.5">
        <Icon
          size={18}
          aria-hidden="true"
          className={`mt-0.5 shrink-0 ${view === "running" ? "animate-spin" : ""}`}
          style={{ color: tone }}
        />
        <div>
          <p className="font-body text-[15px] font-bold leading-tight text-cb-primary">{copy.title}</p>
          <p className="mt-1 font-body text-[13px] leading-[1.45] text-cb-secondary">{copy.body}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {copy.action && (
          <button
            type="button"
            onClick={resume}
            className="min-h-10 rounded-control bg-cb-green px-4 font-body text-[14px] font-bold text-cb-on-accent"
          >
            {copy.action}
          </button>
        )}
        <button
          type="button"
          onClick={dismiss}
          className="min-h-10 px-1 font-body text-[14px] font-semibold text-cb-secondary underline-offset-2 hover:underline"
        >
          {copy.action ? "Dismiss" : "OK"}
        </button>
      </div>
    </div>
  );
}
