/* ─────────────────────────────────────────────
   CLEARBOT — Backend API client
   All fetch calls go through the request() helper
   so errors are always ApiError instances.
   ───────────────────────────────────────────── */

const _raw = process.env.NEXT_PUBLIC_API_URL || "clearbotbackend-adefolabi.fly.dev";
const API_URL = _raw.startsWith("http") ? _raw : `https://${_raw}`;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "Unknown server error");
    throw new ApiError(res.status, text);
  }

  return res.json() as Promise<T>;
}

/* ─── Payment ─────────────────────────────────── */

export interface InitiatePaymentResponse {
  reference: string;
  email: string;
  amount: number; // kobo
  /** True when the student already paid this semester but closed the site before running. */
  alreadyPaid?: boolean;
}

export async function initiatePayment(
  matricNumber: string,
): Promise<InitiatePaymentResponse> {
  return request<InitiatePaymentResponse>("/api/payment/initiate", {
    method: "POST",
    body: JSON.stringify({ matricNumber }),
  });
}

export interface PaymentStatusResponse {
  paid: boolean;
  runCompleted: boolean;
}

export async function checkPaymentStatus(
  reference: string,
): Promise<PaymentStatusResponse> {
  return request<PaymentStatusResponse>(`/api/payment/status/${reference}`);
}

/* ─── Assessment ──────────────────────────────── */

export interface StartAssessmentBody {
  matricNumber: string;
  password: string;
  campus: string;
  defaultRating: number;
  dryRun?: boolean;
}

export interface StartAssessmentResponse {
  jobId: string;
}

export async function startAssessment(
  body: StartAssessmentBody,
): Promise<StartAssessmentResponse> {
  return request<StartAssessmentResponse>("/api/assessment/start", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/* ─── Admin ───────────────────────────────────── */

export interface AdminStats {
  days: number;
  generatedAt: string;
  funnel: { key: string; label: string; count: number }[];
  payments: {
    initiated: number;
    paid: number;
    incomplete: number;
    revenueKobo: number;
    popupOpened: number;
    popupClosedWithoutPaying: number;
  };
  assessments: {
    started: number;
    completed: number;
    failed: number;
    inProgress: number;
    free: number;
    coursesAssessed: number;
  };
  topFailures: { reason: string; count: number }[];
  stoppedAtPayment: { matricNumber: string; at: string; openedPopup: boolean; closedPopup: boolean }[];
  series: { day: string; visitors: number; paid: number; completed: number }[];
  recent: { type: string; matric: string | null; at: string; meta: Record<string, unknown> | null }[];
}

export async function fetchAdminStats(secret: string, days: number): Promise<AdminStats> {
  return request<AdminStats>(`/api/admin/stats?days=${days}`, {
    headers: { "Content-Type": "application/json", "X-Admin-Secret": secret },
  });
}

export interface PromoStatus {
  open: boolean;
  limit: number;
  claimed: number;
  remaining: number;
  allFree: boolean;
}

/** Public: "first N students are free" counter for the landing page. */
export async function fetchPromo(): Promise<PromoStatus> {
  return request<PromoStatus>("/api/promo", { cache: "no-store" });
}

export interface AdminPromo {
  active: boolean;
  open: boolean;
  limit: number;
  claimed: number;
  remaining: number;
  paymentsPausedEnv: boolean;
  claims?: { matricNumber: string; claimedAt: string }[];
}

const adminHeaders = (secret: string) => ({ "Content-Type": "application/json", "X-Admin-Secret": secret });

export async function fetchAdminPromo(secret: string): Promise<AdminPromo> {
  return request<AdminPromo>("/api/admin/promo", { headers: adminHeaders(secret) });
}

export async function updateAdminPromo(
  secret: string,
  body: { freeLimit?: number; delta?: number; active?: boolean },
): Promise<AdminPromo> {
  return request<AdminPromo>("/api/admin/promo", {
    method: "PUT",
    headers: adminHeaders(secret),
    body: JSON.stringify(body),
  });
}

export interface JobStatusResponse {
  status: "running" | "done" | "error";
  startedAt: string;
  summary?: { completed: number; skipped: number; failed: number };
}

/** Throws ApiError(404) when the server no longer knows the run. */
export async function getJobStatus(jobId: string): Promise<JobStatusResponse> {
  return request<JobStatusResponse>(`/api/assessment/status/${jobId}`, { cache: "no-store" });
}

/** Returns the full EventSource URL for a given job ID. */
export function getProgressUrl(jobId: string): string {
  return `${API_URL}/api/assessment/progress/${jobId}`;
}
