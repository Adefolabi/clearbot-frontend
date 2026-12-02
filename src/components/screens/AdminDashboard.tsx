"use client";

/* ─────────────────────────────────────────────
   CLEARBOT — Admin dashboard (/admin)
   Owner-only view of how the bot is doing: payments,
   assessments, the visitor funnel, and who stopped at
   payment. Authenticates with the backend ADMIN_SECRET
   (kept in sessionStorage for the tab's lifetime) and
   refreshes every 60 seconds.
   ───────────────────────────────────────────── */

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, LogOut, RefreshCw, XCircle } from "lucide-react";
import {
  ApiError,
  fetchAdminPromo,
  fetchAdminStats,
  updateAdminPromo,
  type AdminPromo,
  type AdminStats,
} from "@/lib/api";

const SECRET_KEY = "clearbot_admin_secret";
const RANGES = [7, 30, 90];
const REFRESH_MS = 60_000;

const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString("en-NG")}`;
const pct = (n: number, d: number) => (d > 0 ? `${Math.round((n / d) * 100)}%` : "—");

function timeAgo(iso: string): string {
  const s = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

const EVENT_LABELS: Record<string, string> = {
  login_submitted: "Submitted login",
  payment_initiated: "Started payment",
  payment_popup_opened: "Opened payment popup",
  payment_popup_closed: "Closed payment popup",
  payment_success: "Paid",
  start_clicked: "Clicked start",
  assessment_started: "Bot started",
  assessment_completed: "Bot finished",
  assessment_failed: "Bot failed",
};

/* ─── Small building blocks ───────────────────── */

function Card({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-card bg-cb-surface p-5 shadow-card ${className}`}>
      {title && <h2 className="mb-4 font-body text-[13px] font-bold uppercase tracking-[0.06em] text-cb-muted">{title}</h2>}
      {children}
    </section>
  );
}

function Kpi({ label, value, sub, tone }: { label: string; value: string | number; sub?: string; tone?: "good" | "bad" }) {
  const color = tone === "good" ? "text-cb-success" : tone === "bad" ? "text-cb-error" : "text-cb-primary";
  return (
    <div className="rounded-card bg-cb-surface p-5 shadow-card">
      <p className="font-body text-[13px] font-semibold text-cb-secondary">{label}</p>
      <p className={`mt-1 font-display text-[34px] font-semibold leading-none tracking-[-0.02em] ${color}`}>{value}</p>
      {sub && <p className="mt-2 font-body text-[13px] text-cb-muted">{sub}</p>}
    </div>
  );
}

function Funnel({ steps }: { steps: AdminStats["funnel"] }) {
  const top = Math.max(1, steps[0]?.count ?? 0);
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((s, i) => {
        const prev = i > 0 ? steps[i - 1].count : null;
        return (
          <li key={s.key}>
            <div className="mb-1 flex items-baseline justify-between gap-3 font-body text-[14px]">
              <span className="font-semibold text-cb-primary">{s.label}</span>
              <span className="tabular-nums text-cb-secondary">
                {s.count}
                {prev !== null && prev > 0 && (
                  <span className="ml-2 text-cb-muted">{pct(s.count, prev)} of previous</span>
                )}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-cb-elevated">
              <div
                className="h-full rounded-full bg-cb-green transition-[width] duration-700 ease-out"
                style={{ width: `${Math.max(s.count > 0 ? 2 : 0, (s.count / top) * 100)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function DailyChart({ series }: { series: AdminStats["series"] }) {
  const max = Math.max(1, ...series.flatMap((d) => [d.visitors, d.paid, d.completed]));
  const bars: { key: "visitors" | "paid" | "completed"; color: string; label: string }[] = [
    { key: "visitors", color: "var(--text-muted)", label: "Visitors" },
    { key: "paid", color: "var(--accent-green)", label: "Paid" },
    { key: "completed", color: "var(--success)", label: "Bot finished" },
  ];
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-4 font-body text-[13px] text-cb-secondary">
        {bars.map((b) => (
          <span key={b.key} className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: b.color }} />
            {b.label}
          </span>
        ))}
      </div>
      <div className="flex h-40 items-end gap-[3px]" role="img" aria-label="Daily visitors, payments and completed runs">
        {series.map((d) => (
          <div
            key={d.day}
            className="flex h-full min-w-0 flex-1 items-end justify-center gap-px"
            title={`${d.day}: ${d.visitors} visitors, ${d.paid} paid, ${d.completed} finished`}
          >
            {bars.map((b) => (
              <div
                key={b.key}
                className="w-full max-w-[10px] rounded-t-[2px]"
                style={{ height: `${(d[b.key] / max) * 100}%`, minHeight: d[b.key] > 0 ? 2 : 0, background: b.color }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between font-body text-[12px] text-cb-muted">
        <span>{series[0]?.day}</span>
        <span>{series[series.length - 1]?.day}</span>
      </div>
    </div>
  );
}

/* ─── Free-spots control ──────────────────────── */

function PromoCard({
  promo,
  busy,
  onChange,
}: {
  promo: AdminPromo;
  busy: boolean;
  onChange: (body: { freeLimit?: number; delta?: number; active?: boolean }) => void;
}) {
  const [custom, setCustom] = useState("");
  const [confirmEnd, setConfirmEnd] = useState(false);
  const pctUsed = promo.limit > 0 ? Math.min(100, (promo.claimed / promo.limit) * 100) : 0;
  const step = (delta: number) => (
    <button
      key={delta}
      type="button"
      disabled={busy}
      onClick={() => onChange({ delta })}
      className="min-h-10 min-w-12 rounded-control border border-cb-control bg-cb-base px-3 font-body text-[14px] font-bold text-cb-primary disabled:opacity-50"
    >
      {delta > 0 ? `+${delta}` : delta}
    </button>
  );

  return (
    <Card title="Free spots (launch offer)">
      {promo.paymentsPausedEnv && (
        <p className="mb-4 flex items-start gap-2 rounded-[12px] bg-cb-elevated px-3.5 py-3 font-body text-[14px] text-cb-primary">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-cb-warning" />
          <span>
            <b>PAYMENTS_PAUSED is on in Railway,</b> so every student is free regardless of these controls. Remove that
            variable to let this switch decide.
          </span>
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        {/* Counter */}
        <div>
          <p className="font-display text-[44px] font-semibold leading-none tracking-[-0.02em] text-cb-primary">
            {promo.claimed}
            <span className="text-cb-muted"> / {promo.limit}</span>
          </p>
          <p className="mt-1 font-body text-[14px] text-cb-secondary">
            free spots claimed · <b className="text-cb-primary">{promo.remaining}</b> left
          </p>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-cb-elevated">
            <div className="h-full rounded-full bg-cb-success transition-[width] duration-500" style={{ width: `${pctUsed}%` }} />
          </div>
          <p className="mt-3 flex items-center gap-2 font-body text-[14px]">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${promo.open ? "bg-cb-success" : "bg-cb-error"}`}
              aria-hidden="true"
            />
            <span className="text-cb-primary">
              {!promo.active
                ? "Offer ended — everyone pays"
                : promo.remaining === 0
                  ? "Offer full — everyone pays"
                  : "Offer live — new students are free"}
            </span>
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-col gap-4">
          <div>
            <p className="mb-2 font-body text-[13px] font-semibold text-cb-secondary">Change the number of free spots</p>
            <div className="flex flex-wrap gap-2">
              {[-10, -5, -1, 1, 5, 10].map(step)}
            </div>
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const n = Number.parseInt(custom, 10);
                if (Number.isInteger(n) && n >= 0) {
                  onChange({ freeLimit: n });
                  setCustom("");
                }
              }}
            >
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                placeholder="Set total…"
                aria-label="Set total free spots"
                className="min-h-10 w-32 rounded-control border border-cb-control bg-cb-base px-3 font-body text-[14px] text-cb-primary outline-none focus:border-cb-green"
              />
              <button
                type="submit"
                disabled={busy || custom === ""}
                className="min-h-10 rounded-control border border-cb-control bg-cb-base px-3.5 font-body text-[14px] font-bold text-cb-primary disabled:opacity-50"
              >
                Set
              </button>
            </form>
          </div>

          <div>
            {promo.active ? (
              confirmEnd ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-body text-[14px] text-cb-primary">Everyone pays ₦1,500 from now on?</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setConfirmEnd(false);
                      onChange({ active: false });
                    }}
                    className="min-h-10 rounded-control bg-cb-error px-3.5 font-body text-[14px] font-bold text-cb-on-accent disabled:opacity-50"
                  >
                    Yes, start charging
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmEnd(false)}
                    className="min-h-10 rounded-control border border-cb-control px-3.5 font-body text-[14px] font-semibold text-cb-secondary"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmEnd(true)}
                  className="min-h-11 rounded-control bg-cb-green px-4 font-body text-[15px] font-bold text-cb-on-accent disabled:opacity-50"
                >
                  End free offer &amp; start charging
                </button>
              )
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => onChange({ active: true })}
                className="min-h-11 rounded-control border border-cb-success px-4 font-body text-[15px] font-bold text-cb-success disabled:opacity-50"
              >
                Resume free offer
              </button>
            )}
          </div>
        </div>
      </div>

      {promo.claims && promo.claims.length > 0 && (
        <details className="mt-5">
          <summary className="cursor-pointer font-body text-[14px] font-semibold text-cb-secondary">
            Who has a free spot ({promo.claims.length})
          </summary>
          <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
            {promo.claims.map((c) => (
              <li key={c.matricNumber} className="flex justify-between py-1 font-body text-[14px]">
                <span className="tabular-nums text-cb-primary">{c.matricNumber}</span>
                <span className="text-[13px] text-cb-muted">{timeAgo(c.claimedAt)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}

/* ─── Login gate ──────────────────────────────── */

function SecretGate({ onSubmit, error, busy }: { onSubmit: (s: string) => void; error: string; busy: boolean }) {
  const [value, setValue] = useState("");
  return (
    <div className="mx-auto flex w-full max-w-[420px] flex-col gap-4 px-6 pb-16 pt-16">
      <h1 className="font-display text-[30px] font-semibold tracking-[-0.02em] text-cb-primary">Admin</h1>
      <form
        className="flex flex-col gap-4 rounded-card bg-cb-surface p-6 shadow-card"
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) onSubmit(value.trim());
        }}
      >
        <label className="flex flex-col gap-2 font-body text-[14px] font-semibold text-cb-primary">
          Admin secret
          <input
            type="password"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoComplete="off"
            className="min-h-11 rounded-control border border-cb-control bg-cb-base px-3 font-body text-[15px] font-normal text-cb-primary outline-none focus:border-cb-green"
          />
        </label>
        {error && <p role="alert" className="font-body text-[14px] text-cb-error">{error}</p>}
        <button
          type="submit"
          disabled={busy || !value.trim()}
          className="min-h-11 rounded-control bg-cb-green px-4 font-body text-[15px] font-bold text-cb-on-accent disabled:opacity-50"
        >
          {busy ? "Checking…" : "Open dashboard"}
        </button>
      </form>
    </div>
  );
}

/* ─── Dashboard ───────────────────────────────── */

export function AdminDashboard() {
  const [secret, setSecret] = useState<string | null>(null);
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [promo, setPromo] = useState<AdminPromo | null>(null);
  const [promoBusy, setPromoBusy] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSecret(sessionStorage.getItem(SECRET_KEY));
    setReady(true);
  }, []);

  const load = useCallback(
    async (s: string, d: number) => {
      setBusy(true);
      try {
        const [data, promoData] = await Promise.all([fetchAdminStats(s, d), fetchAdminPromo(s)]);
        setStats(data);
        setPromo(promoData);
        setError("");
        sessionStorage.setItem(SECRET_KEY, s);
        setSecret(s);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          sessionStorage.removeItem(SECRET_KEY);
          setSecret(null);
          setStats(null);
          setError("Wrong admin secret.");
        } else if (err instanceof ApiError && err.status === 429) {
          setError("Too many requests — wait a few minutes.");
        } else {
          setError("Couldn't reach the server.");
        }
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  // Load on mount / range change, then refresh on a timer while the tab is visible.
  useEffect(() => {
    if (!secret) return;
    void load(secret, days);
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void load(secret, days);
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [secret, days, load]);

  async function changePromo(body: { freeLimit?: number; delta?: number; active?: boolean }) {
    if (!secret) return;
    setPromoBusy(true);
    try {
      await updateAdminPromo(secret, body);
      setPromo(await fetchAdminPromo(secret)); // re-read so the claims list stays in sync
      setError("");
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? "Wrong admin secret." : "Couldn't update the free spots — try again.");
    } finally {
      setPromoBusy(false);
    }
  }

  if (!ready) return null;

  if (!secret) {
    return <SecretGate busy={busy} error={error} onSubmit={(s) => void load(s, days)} />;
  }

  const p = stats?.payments;
  const a = stats?.assessments;

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-5 px-6 pb-20 pt-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[30px] font-semibold tracking-[-0.02em] text-cb-primary">Admin dashboard</h1>
          <p className="font-body text-[13px] text-cb-muted">
            {stats ? `Updated ${timeAgo(stats.generatedAt)} · refreshes every minute` : "Loading…"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Date range" className="flex overflow-hidden rounded-control border border-cb-control">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setDays(r)}
                aria-pressed={days === r}
                className={`min-h-10 px-3.5 font-body text-[14px] font-semibold ${
                  days === r ? "bg-cb-green text-cb-on-accent" : "bg-cb-surface text-cb-secondary"
                }`}
              >
                {r}d
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void load(secret, days)}
            disabled={busy}
            aria-label="Refresh"
            className="flex min-h-10 min-w-10 items-center justify-center rounded-control border border-cb-control bg-cb-surface text-cb-secondary"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
          </button>
          <button
            type="button"
            onClick={() => {
              sessionStorage.removeItem(SECRET_KEY);
              setSecret(null);
              setStats(null);
              setPromo(null);
            }}
            aria-label="Sign out"
            className="flex min-h-10 min-w-10 items-center justify-center rounded-control border border-cb-control bg-cb-surface text-cb-secondary"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="flex items-center gap-2 rounded-[12px] bg-cb-elevated px-4 py-3 font-body text-[14px] text-cb-error">
          <AlertTriangle size={16} /> {error}
        </p>
      )}

      {!stats || !p || !a ? (
        <div className="flex items-center gap-2 py-16 font-body text-cb-secondary">
          <Loader2 size={18} className="animate-spin" /> Loading stats…
        </div>
      ) : (
        <>
          {promo && <PromoCard promo={promo} busy={promoBusy} onChange={(b) => void changePromo(b)} />}

          {/* KPIs */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Kpi label="Revenue" value={naira(p.revenueKobo)} sub={`${p.paid} paid · last ${stats.days} days`} tone="good" />
            <Kpi label="Paid" value={p.paid} sub={`${pct(p.paid, p.initiated)} of ${p.initiated} who started payment`} />
            <Kpi label="Stopped at payment" value={p.incomplete} sub={`${p.popupClosedWithoutPaying} closed the popup`} tone={p.incomplete > 0 ? "bad" : undefined} />
            <Kpi label="Visitors" value={stats.funnel[0]?.count ?? 0} sub="unique browsers" />
            <Kpi label="Runs started" value={a.started} sub={`${a.free} free / tester`} />
            <Kpi label="Runs completed" value={a.completed} sub={`${pct(a.completed, a.started)} success rate`} tone="good" />
            <Kpi label="Runs failed" value={a.failed} sub={a.inProgress > 0 ? `${a.inProgress} running now` : undefined} tone={a.failed > 0 ? "bad" : undefined} />
            <Kpi label="Courses assessed" value={a.coursesAssessed} sub="across completed runs" />
          </div>

          {/* Funnel + daily */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Visitor funnel">
              <Funnel steps={stats.funnel} />
            </Card>
            <Card title={`Last ${stats.days} days`}>
              <DailyChart series={stats.series} />
            </Card>
          </div>

          {/* Drop-offs + failures */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Stopped at payment">
              {stats.stoppedAtPayment.length === 0 ? (
                <p className="font-body text-[14px] text-cb-secondary">Nobody is stuck at payment.</p>
              ) : (
                <ul className="flex flex-col divide-y divide-cb-border">
                  {stats.stoppedAtPayment.map((r) => (
                    <li key={`${r.matricNumber}-${r.at}`} className="flex items-center justify-between gap-3 py-2.5 font-body text-[14px]">
                      <span className="font-semibold tabular-nums text-cb-primary">{r.matricNumber}</span>
                      <span className="flex items-center gap-3 text-cb-secondary">
                        <span className="text-[13px] text-cb-muted">
                          {r.closedPopup ? "closed popup" : r.openedPopup ? "opened popup" : "never opened popup"}
                        </span>
                        <span className="w-16 text-right text-[13px] text-cb-muted">{timeAgo(r.at)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <div className="flex flex-col gap-4">
              <Card title="Why runs failed">
                {stats.topFailures.length === 0 ? (
                  <p className="font-body text-[14px] text-cb-secondary">No failures in this period.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {stats.topFailures.map((f) => (
                      <li key={f.reason} className="flex items-start justify-between gap-3 font-body text-[14px]">
                        <span className="text-cb-primary">{f.reason}</span>
                        <span className="font-semibold tabular-nums text-cb-error">{f.count}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card title="Recent activity">
                {stats.recent.length === 0 ? (
                  <p className="font-body text-[14px] text-cb-secondary">Nothing yet.</p>
                ) : (
                  <ul className="flex max-h-[320px] flex-col gap-2 overflow-y-auto">
                    {stats.recent.map((e, i) => {
                      const Icon = e.type === "assessment_failed" ? XCircle : e.type === "payment_success" || e.type === "assessment_completed" ? CheckCircle2 : null;
                      return (
                        <li key={`${e.at}-${i}`} className="flex items-center justify-between gap-3 font-body text-[14px]">
                          <span className="flex items-center gap-2 text-cb-primary">
                            {Icon && (
                              <Icon size={15} className={e.type === "assessment_failed" ? "text-cb-error" : "text-cb-success"} />
                            )}
                            {EVENT_LABELS[e.type] ?? e.type}
                            {e.matric && <span className="text-cb-muted">· {e.matric}</span>}
                          </span>
                          <span className="shrink-0 text-[13px] text-cb-muted">{timeAgo(e.at)}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
