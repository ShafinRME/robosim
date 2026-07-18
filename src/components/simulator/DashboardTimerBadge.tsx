"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSessionTimer } from "@/hooks/useSessionTimer";
import {
  endSessionAction,
  checkSessionStatusAction,
  heartbeatNormalSessionAction,
} from "@/app/actions/session";
import UnlimitedSessionTracker from "./UnlimitedSessionTracker";

const BLINK_THRESHOLD_SECONDS = 3 * 60; // 3 minutes

interface DashboardTimerBadgeProps {
  activeRobotId?: string;
}

export default function DashboardTimerBadge({
  activeRobotId,
}: DashboardTimerBadgeProps) {
  const router = useRouter();
  const [role, setRole] = useState<"normal" | "premium" | "admin" | null>(null);
  const [showExpiredOverlay, setShowExpiredOverlay] = useState(false);

  const timer = useSessionTimer({
    role: role ?? "normal",
    onExpire: () => {
      endSessionAction();
      setShowExpiredOverlay(true);
      setTimeout(() => router.push("/dashboard"), 2500);
    },
  });

  // Heartbeat every 60s while a normal-tier session is genuinely active —
  // keeps last_heartbeat_at fresh so an abandoned tab (closed, crashed,
  // device slept) gets correctly recognized as stale by
  // getActiveSessions()'s lazy-cleanup, instead of showing as "active"
  // indefinitely on the admin dashboard.
  useEffect(() => {
    if (role !== "normal") return;
    if (timer.status !== "active" && timer.status !== "expiring") return;

    heartbeatNormalSessionAction();
    const interval = setInterval(() => {
      heartbeatNormalSessionAction();
    }, 60_000);

    return () => clearInterval(interval);
  }, [role, timer.status]);

  useEffect(() => {
    checkSessionStatusAction().then((res) => {
      if (!res.success) return;
      setRole(res.role);

      if (res.role !== "normal") return; // premium/admin: no timer to restore

      if (res.cooldownUntil) {
        router.push("/dashboard");
        return;
      }

      if (res.sessionActive) {
        timer.restoreFromServer({
          cooldownUntil: res.cooldownUntil,
          sessionActive: res.sessionActive,
          sessionStart: res.sessionStart,
        });
      } else {
        // No active session recorded — shouldn't happen since middleware
        // requires an active session to reach /simulation, but fail safe.
        router.push("/dashboard");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isUrgent =
    role === "normal" &&
    (timer.status === "active" || timer.status === "expiring") &&
    timer.secondsRemaining <= BLINK_THRESHOLD_SECONDS;

  return (
    <>
      <style>{`
        @keyframes timerBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }
      `}</style>

      <div
        style={{
          position: "absolute",
          top: "20px",
          left: "20px",
          zIndex: 11,
          display: "flex",
          alignItems: "center",
          gap: "10px",
        }}
      >
        <Link
          href="/dashboard"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "7px",
            padding: "6px 12px",
            borderRadius: "10px",
            background: "rgba(10,10,10,0.82)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgba(127,119,221,0.25)",
            textDecoration: "none",
          }}
          title="Back to Dashboard"
        >
          <img
            src="/logo.png"
            alt="RoboSim"
            style={{ width: 22, height: 22, borderRadius: 6 }}
          />
          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: "#fff",
              letterSpacing: -0.3,
            }}
          >
            Dashboard
          </span>
        </Link>

        {/* Live session timer — normal role only */}
        {role === "normal" &&
          (timer.status === "active" || timer.status === "expiring") && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 12px",
                borderRadius: "10px",
                background: isUrgent
                  ? "rgba(239,68,68,0.12)"
                  : "rgba(127,119,221,0.08)",
                border: `1px solid ${
                  isUrgent ? "rgba(239,68,68,0.4)" : "rgba(127,119,221,0.25)"
                }`,
                animation: isUrgent
                  ? "timerBlink 1s ease-in-out infinite"
                  : "none",
              }}
            >
              <span style={{ fontSize: 12 }}>{isUrgent ? "🔴" : "⏱"}</span>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                  color: isUrgent ? "#EF4444" : "rgba(255,255,255,0.75)",
                }}
              >
                {timer.sessionFormatted}
              </span>
            </div>
          )}
      </div>

      {role === "premium" || role === "admin" ? (
        <UnlimitedSessionTracker activeRobotId={activeRobotId} />
      ) : null}

      {showExpiredOverlay && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10000,
            background: "rgba(10,10,10,0.92)",
            backdropFilter: "blur(20px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div style={{ fontSize: 40 }}>⏱</div>
          <h2
            style={{ fontSize: 22, fontWeight: 800, color: "#fff", margin: 0 }}
          >
            Session Time Expired
          </h2>
          <p
            style={{
              fontSize: 14,
              color: "rgba(255,255,255,0.5)",
              textAlign: "center",
              maxWidth: 320,
            }}
          >
            Your 45-minutes session has ended. You`&apos;`ll enter a 6-hour
            cooldown before your next session.
          </p>
          <p style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }}>
            Redirecting to dashboard...
          </p>
        </div>
      )}
    </>
  );
}
