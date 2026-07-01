"use client";

import { useState, useEffect, useRef, useCallback } from "react";

export type SessionStatus =
  | "idle" // not started yet
  | "active" // timer running
  | "expiring" // under 5 minutes left
  | "expired" // time's up
  | "cooldown" // in 6-hour cooldown
  | "unlimited"; // premium user, no limit

export interface SessionTimerState {
  status: SessionStatus;
  secondsRemaining: number;
  cooldownEndsAt: Date | null;
  cooldownSecondsRemaining: number;
}

const SESSION_DURATION_SECONDS = 30 * 60; // 30 minutes
const COOLDOWN_DURATION_SECONDS = 6 * 60 * 60; // 6 hours
const EXPIRING_THRESHOLD_SECONDS = 5 * 60; // warn at 5 min left

interface UseSessionTimerOptions {
  role: "normal" | "premium" | "admin";
  onExpire?: () => void;
  onCooldownEnd?: () => void;
}

export function useSessionTimer({
  role,
  onExpire,
  onCooldownEnd,
}: UseSessionTimerOptions) {
  const [state, setState] = useState<SessionTimerState>({
    status: role === "normal" ? "idle" : "unlimited",
    secondsRemaining: SESSION_DURATION_SECONDS,
    cooldownEndsAt: null,
    cooldownSecondsRemaining: 0,
  });

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const onExpireRef = useRef(onExpire);
  const onCooldownEndRef = useRef(onCooldownEnd);

  // Keep refs current without restarting effects
  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);
  useEffect(() => {
    onCooldownEndRef.current = onCooldownEnd;
  }, [onCooldownEnd]);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // ── Start session ─────────────────────────────────────────────────────────
  const startSession = useCallback(() => {
    if (role !== "normal") return; // premium/admin: unlimited
    clearTimer();

    setState({
      status: "active",
      secondsRemaining: SESSION_DURATION_SECONDS,
      cooldownEndsAt: null,
      cooldownSecondsRemaining: 0,
    });

    intervalRef.current = setInterval(() => {
      setState((prev) => {
        if (prev.status !== "active" && prev.status !== "expiring") return prev;

        const next = prev.secondsRemaining - 1;

        if (next <= 0) {
          clearInterval(intervalRef.current!);
          intervalRef.current = null;
          onExpireRef.current?.();

          // Start cooldown
          const cooldownEndsAt = new Date(
            Date.now() + COOLDOWN_DURATION_SECONDS * 1000,
          );
          return {
            status: "expired",
            secondsRemaining: 0,
            cooldownEndsAt,
            cooldownSecondsRemaining: COOLDOWN_DURATION_SECONDS,
          };
        }

        return {
          ...prev,
          status: next <= EXPIRING_THRESHOLD_SECONDS ? "expiring" : "active",
          secondsRemaining: next,
        };
      });
    }, 1000);
  }, [role, clearTimer]);

  // ── Start cooldown (after expiry) ─────────────────────────────────────────
  const startCooldown = useCallback(
    (endsAt?: Date) => {
      clearTimer();
      const cooldownEndsAt =
        endsAt ?? new Date(Date.now() + COOLDOWN_DURATION_SECONDS * 1000);
      const secondsLeft = Math.max(
        0,
        Math.floor((cooldownEndsAt.getTime() - Date.now()) / 1000),
      );

      setState({
        status: "cooldown",
        secondsRemaining: 0,
        cooldownEndsAt,
        cooldownSecondsRemaining: secondsLeft,
      });

      intervalRef.current = setInterval(() => {
        setState((prev) => {
          if (prev.status !== "cooldown") return prev;

          const next = prev.cooldownSecondsRemaining - 1;
          if (next <= 0) {
            clearInterval(intervalRef.current!);
            intervalRef.current = null;
            onCooldownEndRef.current?.();
            return {
              status: "idle",
              secondsRemaining: SESSION_DURATION_SECONDS,
              cooldownEndsAt: null,
              cooldownSecondsRemaining: 0,
            };
          }
          return { ...prev, cooldownSecondsRemaining: next };
        });
      }, 1000);
    },
    [clearTimer],
  );

  // ── Manual end session early ──────────────────────────────────────────────
  const endSession = useCallback(() => {
    clearTimer();
    setState({
      status: "idle",
      secondsRemaining: SESSION_DURATION_SECONDS,
      cooldownEndsAt: null,
      cooldownSecondsRemaining: 0,
    });
  }, [clearTimer]);

  // ── Restore from server state (on page load) ──────────────────────────────
  const restoreFromServer = useCallback(
    (data: { cooldownUntil: string | null; sessionActive: boolean }) => {
      if (role !== "normal") return;

      if (data.cooldownUntil) {
        const endsAt = new Date(data.cooldownUntil);
        if (endsAt > new Date()) {
          startCooldown(endsAt);
          return;
        }
      }

      if (data.sessionActive) {
        startSession();
      }
    },
    [role, startCooldown, startSession],
  );

  // ── Cleanup on unmount ────────────────────────────────────────────────────
  useEffect(() => () => clearTimer(), [clearTimer]);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const formatTime = (seconds: number): string => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const sessionFormatted = formatTime(state.secondsRemaining);
  const cooldownFormatted = formatTime(state.cooldownSecondsRemaining);

  return {
    ...state,
    startSession,
    endSession,
    startCooldown,
    restoreFromServer,
    sessionFormatted,
    cooldownFormatted,
    isLimited: role === "normal",
  };
}
