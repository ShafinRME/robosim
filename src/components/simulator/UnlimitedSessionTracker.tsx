"use client";

import { useEffect, useRef } from "react";
import {
  startUnlimitedSessionAction,
  heartbeatSessionAction,
  endUnlimitedSessionAction,
} from "@/app/actions/session";

const HEARTBEAT_INTERVAL_MS = 60 * 1000; // update every 1 minute

export default function UnlimitedSessionTracker() {
  const sessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    let heartbeatInterval: NodeJS.Timeout | null = null;

    startUnlimitedSessionAction().then((res) => {
      if (!res.success || !res.sessionId) return;
      sessionIdRef.current = res.sessionId;

      heartbeatInterval = setInterval(() => {
        if (sessionIdRef.current) {
          heartbeatSessionAction(sessionIdRef.current);
        }
      }, HEARTBEAT_INTERVAL_MS);
    });

    // Best-effort close-out on unmount (navigating away within the app)
    return () => {
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      if (sessionIdRef.current) {
        endUnlimitedSessionAction(sessionIdRef.current);
      }
    };
  }, []);

  return null;
}
