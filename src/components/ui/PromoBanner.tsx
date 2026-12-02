"use client";

/* Landing/login banner: "First N students are free" with a live spots-left counter.
   Renders nothing when the offer is off, full, or couldn't be loaded. */

import { Gift } from "lucide-react";
import { usePromo } from "@/hooks/usePromo";

export function PromoBanner({ className = "" }: { className?: string }) {
  const promo = usePromo();
  if (!promo || !promo.open) return null;

  const hasCount = !promo.allFree && promo.limit > 0;
  const pct = hasCount ? Math.min(100, Math.round((promo.claimed / promo.limit) * 100)) : 0;

  return (
    <div
      role="status"
      className={`flex w-full flex-col gap-2.5 rounded-[14px] border border-cb-success px-4 py-3.5 lg:max-w-[520px] ${className}`}
      style={{ background: "color-mix(in srgb, var(--success) 8%, var(--bg-surface))" }}
    >
      <div className="flex items-center gap-2.5">
        <Gift size={18} className="shrink-0 text-cb-success" aria-hidden="true" />
        <p className="font-body text-[15px] font-bold leading-tight text-cb-primary">
          {promo.allFree ? "Free for now — no payment needed" : `First ${promo.limit} students are free`}
        </p>
      </div>

      {hasCount && (
        <>
          <div
            className="h-2 overflow-hidden rounded-full bg-cb-elevated"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={promo.limit}
            aria-valuenow={promo.claimed}
            aria-label="Free spots claimed"
          >
            <div
              className="h-full rounded-full bg-cb-success transition-[width] duration-700 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="font-body text-[13px] text-cb-secondary">
            <span className="font-bold tabular-nums text-cb-primary">{promo.remaining}</span>{" "}
            {promo.remaining === 1 ? "spot" : "spots"} left of {promo.limit} · then ₦1,500
          </p>
        </>
      )}
    </div>
  );
}
