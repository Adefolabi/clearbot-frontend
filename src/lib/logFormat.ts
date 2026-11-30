/* ─────────────────────────────────────────────
   CLEARBOT — Log message formatting
   Pure helpers that turn raw SSE log text into
   clean, professional copy for the activity log.
   ───────────────────────────────────────────── */

// Pictographs, dingbats, arrows-as-emoji and the emoji variation selector.
const EMOJI_RE =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{23E9}-\u{23FF}\u{2139}\u{2B50}\u{FE0F}]/gu;

/** Removes emoji and collapses the whitespace they leave behind. */
export function stripEmoji(text: string): string {
  return text.replace(EMOJI_RE, "").replace(/\s{2,}/g, " ").trim();
}

/**
 * Clean message for display. The course code is shown in its own badge,
 * so a leading "CSC 301 — " prefix is dropped to avoid saying it twice.
 */
export function formatLogMessage(message: string, courseCode?: string): string {
  let text = stripEmoji(message);
  if (courseCode && text.startsWith(courseCode)) {
    text = text.slice(courseCode.length).replace(/^\s*[—–:-]\s*/, "");
  }
  // Sentence-case the first letter so trimmed fragments still read well.
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "00:07", "01:42" — elapsed time since the run started. */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
