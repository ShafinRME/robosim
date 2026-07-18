"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface SimulatorButtonProps {
  isLoggedIn: boolean;
  cooldownUntil: string | null;
  size?: "sm" | "lg";
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return "Ready";
  const totalSeconds = Math.floor(ms / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export default function SimulatorButton({
  isLoggedIn,
  cooldownUntil,
  size = "sm",
}: SimulatorButtonProps) {
  const padding = size === "lg" ? "14px 28px" : "8px 16px";
  const fontSize = size === "lg" ? 15 : 13;
  const borderRadius = size === "lg" ? 12 : 9;
  const [msLeft, setMsLeft] = useState<number>(() => {
    if (!cooldownUntil) return 0;
    return Math.max(0, new Date(cooldownUntil).getTime() - Date.now());
  });

  useEffect(() => {
    if (!cooldownUntil || msLeft <= 0) return;
    const interval = setInterval(() => {
      const remaining = Math.max(
        0,
        new Date(cooldownUntil).getTime() - Date.now(),
      );
      setMsLeft(remaining);
      if (remaining <= 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldownUntil, msLeft]);

  const inCooldown = msLeft > 0;

  // ── Not logged in ──────────────────────────────────────────────────────────
  if (!isLoggedIn) {
    return (
      <Link
        href="/auth/login?redirect=/simulation"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 7,
          padding,
          borderRadius,
          background: "linear-gradient(135deg, #7F77DD, #378ADD)",
          color: "#fff",
          fontSize,
          fontWeight: 700,
          textDecoration: "none",
          boxShadow: "0 0 20px rgba(127,119,221,0.35)",
          letterSpacing: 0.2,
          transition: "all 0.2s ease",
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ fontSize: fontSize + 1 }}>🦾</span>
        Launch Simulator
      </Link>
    );
  }

  // ── In cooldown ────────────────────────────────────────────────────────────
  if (inCooldown) {
    return (
      <div
        title={`Session cooldown — available in ${formatCountdown(msLeft)}`}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 7,
          padding,
          borderRadius,
          background: "rgba(251,191,36,0.08)",
          border: "1px solid rgba(251,191,36,0.3)",
          color: "#FBBF24",
          fontSize,
          fontWeight: 700,
          cursor: "not-allowed",
          letterSpacing: 0.2,
          whiteSpace: "nowrap",
          userSelect: "none",
        }}
      >
        <span style={{ fontSize }}>⏱</span>
        {formatCountdown(msLeft)}
      </div>
    );
  }

  // ── Free to use ────────────────────────────────────────────────────────────
  return (
    <Link
      href="/simulation"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 7,
        padding,
        borderRadius,
        background: "rgba(29,158,117,0.12)",
        border: "1px solid rgba(29,158,117,0.4)",
        color: "#1D9E75",
        fontSize,
        fontWeight: 700,
        textDecoration: "none",
        boxShadow: "0 0 16px rgba(29,158,117,0.2)",
        letterSpacing: 0.2,
        whiteSpace: "nowrap",
        transition: "all 0.2s ease",
      }}
    >
      <span
        style={{
          width: 7,
          height: 7,
          borderRadius: "50%",
          background: "#1D9E75",
          boxShadow: "0 0 8px #1D9E75",
          display: "inline-block",
          flexShrink: 0,
        }}
      />
      🚀 Launch Simulator
    </Link>
  );
}
