"use client";

import { useCallback } from "react";
import { useConvex } from "convex/react";
import { api } from "../../convex/_generated/api";

export type UsageEvent = "visit" | "search" | "reminder";

const LOG_TIMEOUT_MS = 4000;
const VISIT_SESSION_KEY = "trialcover.visitLogged";

// Fire-and-forget usage counting. The Convex deployment may not have
// `events:log` yet (or be unreachable): every failure is silent and
// nothing here ever blocks the UI, same philosophy as the bundled
// library fallback.
export function useLogEvent() {
  const convex = useConvex();
  return useCallback(
    (type: UsageEvent) => {
      try {
        void Promise.race([
          convex.mutation(api.events.log, { type }),
          new Promise((_, reject) =>
            window.setTimeout(() => reject(new Error("log timed out")), LOG_TIMEOUT_MS)
          ),
        ]).catch(() => {});
      } catch {
        // Never let counting break the product.
      }
    },
    [convex]
  );
}

// Log one visit per browser session.
export function useLogVisitOnce() {
  const logEvent = useLogEvent();
  return useCallback(() => {
    try {
      if (window.sessionStorage.getItem(VISIT_SESSION_KEY)) return;
      window.sessionStorage.setItem(VISIT_SESSION_KEY, "1");
    } catch {
      // Storage unavailable: still log; worst case it double-counts.
    }
    logEvent("visit");
  }, [logEvent]);
}
