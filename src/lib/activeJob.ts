/* ─────────────────────────────────────────────
   CLEARBOT — Remembers the run in progress
   The bot keeps running on the server after a student
   closes the tab, but the tab-scoped session is wiped.
   This keeps just the run's id + matric in localStorage
   so the site can offer to reopen it. No password, no
   payment details.
   ───────────────────────────────────────────── */

const KEY = "clearbot-active-job";
const MAX_AGE_MS = 3 * 60 * 60 * 1000; // server forgets jobs after ~2h

export interface ActiveJob {
  jobId: string;
  matricNumber: string;
  startedAt: number;
}

export function saveActiveJob(job: ActiveJob): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(job));
  } catch {
    /* storage unavailable — resume just won't be offered */
  }
}

export function loadActiveJob(): ActiveJob | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const j = JSON.parse(raw) as Partial<ActiveJob>;
    if (
      typeof j.jobId !== "string" ||
      typeof j.matricNumber !== "string" ||
      typeof j.startedAt !== "number" ||
      Date.now() - j.startedAt > MAX_AGE_MS
    ) {
      localStorage.removeItem(KEY);
      return null;
    }
    return { jobId: j.jobId, matricNumber: j.matricNumber, startedAt: j.startedAt };
  } catch {
    return null;
  }
}

export function clearActiveJob(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
