/* ─────────────────────────────────────────────
   CLEARBOT — Anonymous funnel analytics
   Fire-and-forget events to POST /api/track so the
   admin dashboard can see where people drop off.
   Sends a random per-browser id, optionally a matric
   number, and a page path. Never sends passwords.
   Failures are silent: tracking must never get in a
   student's way.
   ───────────────────────────────────────────── */

const _raw = process.env.NEXT_PUBLIC_API_URL || "clearbotbackend-adefolabi.fly.dev";
const API_URL = _raw.startsWith("http") ? _raw : `https://${_raw}`;
const SID_KEY = "clearbot_sid";

export type TrackEvent =
  | "page_view"
  | "login_submitted"
  | "payment_popup_opened"
  | "payment_popup_closed"
  | "payment_success"
  | "start_clicked";

function getSid(): string | null {
  try {
    let sid = localStorage.getItem(SID_KEY);
    if (!sid) {
      sid = crypto.randomUUID();
      localStorage.setItem(SID_KEY, sid);
    }
    return sid;
  } catch {
    return null; // storage blocked (private mode etc.) — skip tracking
  }
}

export function track(type: TrackEvent, extra: { matric?: string; path?: string } = {}): void {
  if (typeof window === "undefined") return;
  const sid = getSid();
  if (!sid) return;
  try {
    void fetch(`${API_URL}/api/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, sid, ...extra }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* ignore */
  }
}
