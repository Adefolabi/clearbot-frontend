"use client";

/* Reports each route change to the funnel analytics. Renders nothing.
   The /admin dashboard is excluded so the owner doesn't skew the numbers. */

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/track";

export function PageTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    track("page_view", { path: pathname });
  }, [pathname]);

  return null;
}
