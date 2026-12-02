"use client";

/* Fetches the "first N students are free" counter. Returns null until loaded or if
   the request fails, so the UI simply shows the normal price in that case. Re-checks
   every 30s so the count stays fresh while someone reads the page. */

import { useEffect, useState } from "react";
import { fetchPromo, type PromoStatus } from "@/lib/api";

export function usePromo(): PromoStatus | null {
  const [promo, setPromo] = useState<PromoStatus | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetchPromo()
        .then((p) => alive && setPromo(p))
        .catch(() => alive && setPromo(null));
    void load();
    const id = setInterval(load, 30_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return promo;
}
