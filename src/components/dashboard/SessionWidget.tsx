"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSessionTimer } from "@/hooks/useSessionTimer";
import { startSessionAction, endSessionAction } from "@/app/actions/session";

interface SessionWidgetProps {
  role: "normal" | "premium" | "admin";
  sessionLimits: {
    session_start: string | null;
    session_end: string | null;
    cooldown_until: string | null;
    total_time_today: number;
  } | null;
}

export default function SessionWidget({
  role,
  sessionLimits,
}: SessionWidgetProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [startError, setStartError] = useState<string | null>(null);

  const timer = useSessionTimer({
    role,
    onExpire: () => {
      endSessionAction();
    },
  });

  const handleStartSession = () => {
    setStartError(null);
    startTransition(async () => {
      const result = await startSessionAction();
      if (result.success) {
        timer.startSession();
        router.push("/simulation");
      } else {
        setStartError(result.error ?? "Unable to start session");
        // Server is authoritative — if it says cooldown, resync the client timer
        if (result.cooldownUntil) {
          timer.startCooldown(new Date(result.cooldownUntil));
        }
      }
    });
  };

  // Restore timer state from server on mount
  useEffect(() => {
    if (!sessionLimits) return;
    const sessionActive =
      !!sessionLimits.session_start && !sessionLimits.session_end;
    timer.restoreFromServer({
      cooldownUntil: sessionLimits.cooldown_until,
      sessionActive,
      sessionStart: sessionLimits.session_start,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionLimits]);

  // ── Premium / Admin — unlimited ──────────────────────────────────────────
  if (role !== "normal") {
    return (
      <div
        style={{
          background: "rgba(29,158,117,0.06)",
          border: "1px solid rgba(29,158,117,0.25)",
          borderRadius: 16,
          padding: "24px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 8,
          }}
        >
          <span style={{ fontSize: 20 }}>♾️</span>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: "#1D9E75",
              margin: 0,
            }}
          >
            Unlimited Simulation Time
          </h3>
        </div>
        <p style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", margin: 0 }}>
          {role === "premium" ? "Premium" : "Admin"} accounts have no session
          limits.
        </p>
      </div>
    );
  }

  // ── Cooldown active ───────────────────────────────────────────────────────
  if (timer.status === "cooldown") {
    return (
      <div
        style={{
          background: "rgba(251,191,36,0.06)",
          border: "1px solid rgba(251,191,36,0.25)",
          borderRadius: 16,
          padding: "24px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 12,
          }}
        >
          <span style={{ fontSize: 20 }}>⏱</span>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: "#FBBF24",
              margin: 0,
            }}
          >
            Session Cooldown
          </h3>
        </div>
        <div
          style={{
            fontSize: 32,
            fontWeight: 800,
            color: "#fff",
            fontVariantNumeric: "tabular-nums",
            marginBottom: 8,
          }}
        >
          {timer.cooldownFormatted}
        </div>
        <p style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", margin: 0 }}>
          You can start a new session once this timer ends. Upgrade to Premium
          for unlimited access.
        </p>
      </div>
    );
  }

  // ── Active session ────────────────────────────────────────────────────────
  if (timer.status === "active" || timer.status === "expiring") {
    return (
      <div
        style={{
          background:
            timer.status === "expiring"
              ? "rgba(239,68,68,0.06)"
              : "rgba(127,119,221,0.06)",
          border: `1px solid ${
            timer.status === "expiring"
              ? "rgba(239,68,68,0.3)"
              : "rgba(127,119,221,0.25)"
          }`,
          borderRadius: 16,
          padding: "24px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 12,
          }}
        >
          <span style={{ fontSize: 20 }}>
            {timer.status === "expiring" ? "⚠️" : "🟢"}
          </span>
          <h3
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: timer.status === "expiring" ? "#EF4444" : "#7F77DD",
              margin: 0,
            }}
          >
            Session Active
          </h3>
        </div>
        <div
          style={{
            fontSize: 32,
            fontWeight: 800,
            color: "#fff",
            fontVariantNumeric: "tabular-nums",
            marginBottom: 12,
          }}
        >
          {timer.sessionFormatted}
        </div>
        <Link
          href="/simulation"
          style={{
            display: "inline-block",
            padding: "8px 18px",
            borderRadius: 9,
            background: "linear-gradient(135deg, #7F77DD, #378ADD)",
            color: "#fff",
            fontSize: 13,
            fontWeight: 700,
            textDecoration: "none",
          }}
        >
          🚀 Continue Simulating
        </Link>
      </div>
    );
  }

  // ── Idle — ready to start ────────────────────────────────────────────────
  return (
    <div
      style={{
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.07)",
        borderRadius: 16,
        padding: "24px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 12,
        }}
      >
        <span style={{ fontSize: 20 }}>⚪</span>
        <h3
          style={{
            fontSize: 15,
            fontWeight: 700,
            color: "rgba(255,255,255,0.7)",
            margin: 0,
          }}
        >
          Ready to Simulate
        </h3>
      </div>
      <p
        style={{
          fontSize: 12,
          color: "rgba(255,255,255,0.4)",
          marginBottom: 16,
        }}
      >
        You have 45 minutes per session, with a 6-hour cooldown between
        sessions.
      </p>

      {startError && (
        <div
          style={{
            fontSize: 12,
            color: "#EF4444",
            background: "rgba(239,68,68,0.08)",
            border: "1px solid rgba(239,68,68,0.25)",
            borderRadius: 8,
            padding: "8px 12px",
            marginBottom: 12,
          }}
        >
          {startError}
        </div>
      )}

      <button
        onClick={handleStartSession}
        disabled={isPending}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          padding: "10px 22px",
          borderRadius: 9,
          border: "none",
          background: "linear-gradient(135deg, #7F77DD, #378ADD)",
          color: "#fff",
          fontSize: 13,
          fontWeight: 700,
          cursor: isPending ? "not-allowed" : "pointer",
          opacity: isPending ? 0.6 : 1,
        }}
      >
        {isPending ? <>⏳ Checking session...</> : <>🚀 Start Session</>}
      </button>
    </div>
  );
}
