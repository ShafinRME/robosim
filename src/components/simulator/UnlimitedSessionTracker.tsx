"use client";

import { useEffect, useRef } from "react";
import {
  startUnlimitedSessionAction,
  heartbeatSessionAction,
  endUnlimitedSessionAction,
  updateUnlimitedSessionRobotAction,
} from "@/app/actions/session";

const HEARTBEAT_INTERVAL_MS = 60 * 1000; // update every 1 minute

interface UnlimitedSessionTrackerProps {
  activeRobotId?: string;
}

export default function UnlimitedSessionTracker({
  activeRobotId,
}: UnlimitedSessionTrackerProps) {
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

  // Keep simulation_sessions.robot_used accurate for premium/admin — fires
  // whenever the active robot changes, once the session has actually
  // started (sessionIdRef is set asynchronously above).
  useEffect(() => {
    if (!activeRobotId || !sessionIdRef.current) return;
    updateUnlimitedSessionRobotAction(sessionIdRef.current, activeRobotId);
  }, [activeRobotId]);

  return null;
}
