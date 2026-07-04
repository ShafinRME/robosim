/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/purity */
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useState, useEffect, useCallback } from "react";
import { getActiveSessions, type ActiveSessionRow } from "@/app/actions/admin";

const POLL_INTERVAL_MS = 10_000;

const ROLE_COLORS: Record<string, string> = {
  normal: "#7F77DD",
  premium: "#FBBF24",
  admin: "#D85A30",
};

const ROBOT_LABELS: Record<string, string> = {
  ur5: "UR5",
  scara: "SCARA",
  planar3dof: "3-DOF",
};

function formatElapsed(startedAt: string): string {
  const elapsedMs = Date.now() - new Date(startedAt).getTime();
  const minutes = Math.floor(elapsedMs / 60000);
  const seconds = Math.floor((elapsedMs % 60000) / 1000);
  return `${minutes}m ${seconds}s`;
}

export default function ActiveSessionsPanel() {
  const [sessions, setSessions] = useState<ActiveSessionRow[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [tick, setTick] = useState(0); // forces elapsed-time re-render

  const loadSessions = useCallback(async () => {
    const res = await getActiveSessions();
    if (res.authorized) {
      setSessions(res.sessions ?? []);
      setLastUpdated(new Date());
    }
  }, []);

  useEffect(() => {
    loadSessions();
    const pollInterval = setInterval(loadSessions, POLL_INTERVAL_MS);
    const tickInterval = setInterval(() => setTick((t) => t + 1), 1000);
    return () => {
      clearInterval(pollInterval);
      clearInterval(tickInterval);
    };
  }, [loadSessions]);

  return (
    <div
      style={{
        background: "rgba(29,158,117,0.03)",
        border: "1px solid rgba(29,158,117,0.15)",
        borderRadius: 16,
        padding: "24px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: "#1D9E75",
              boxShadow: "0 0 8px #1D9E75",
              animation: "adminPulse 2s ease-in-out infinite",
              display: "inline-block",
            }}
          />
          <h3
            style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}
          >
            Live Active Sessions
          </h3>
        </div>
        <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
          {lastUpdated
            ? `Updated ${Math.floor((Date.now() - lastUpdated.getTime()) / 1000)}s ago`
            : "Loading..."}
        </span>
      </div>

      {sessions.length === 0 ? (
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>
          No users currently simulating.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {sessions.map((s) => (
            <div
              key={s.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.05)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: "#1D9E75",
                    boxShadow: "0 0 6px #1D9E75",
                  }}
                />
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "rgba(255,255,255,0.8)",
                  }}
                >
                  {s.first_name} {s.last_name}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: ROLE_COLORS[s.role],
                    background: `${ROLE_COLORS[s.role]}15`,
                    borderRadius: 5,
                    padding: "2px 7px",
                    letterSpacing: 0.3,
                    textTransform: "uppercase",
                  }}
                >
                  {s.role}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
                  {s.robot_used
                    ? (ROBOT_LABELS[s.robot_used] ?? s.robot_used)
                    : "—"}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    color: "#1D9E75",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {formatElapsed(s.started_at)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <style>{`
        @keyframes adminPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}
