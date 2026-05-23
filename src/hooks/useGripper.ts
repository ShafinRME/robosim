import { useState, useCallback, useRef } from "react";
import { GripperGeometry } from "@/lib/gripperGeometry";

export interface GripperState {
  openAmount: number; // 0=closed, 1=open
  isAnimating: boolean;
  label: string; // "Open" | "Closed" | "Partial"
}

export function useGripper() {
  const [state, setState] = useState<GripperState>({
    openAmount: 0,
    isAnimating: false,
    label: "Closed",
  });

  const gripperRef = useRef<GripperGeometry | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // ── Register gripper geometry ─────────────────────────────────────────────

  const registerGripper = useCallback((g: GripperGeometry) => {
    gripperRef.current = g;
    g.setOpenAmount(0);
  }, []);

  // ── Set open amount directly (from slider) ────────────────────────────────

  const setOpenAmount = useCallback((amount: number) => {
    const t = Math.max(0, Math.min(1, amount));
    if (gripperRef.current) {
      gripperRef.current.setOpenAmount(t);
    }
    setState({
      openAmount: t,
      isAnimating: false,
      label: t === 0 ? "Closed" : t === 1 ? "Open" : "Partial",
    });
  }, []);

  // ── Animate to target amount ──────────────────────────────────────────────

  const animateTo = useCallback(
    (targetAmount: number, durationMs: number = 400) => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }

      const startAmount = state.openAmount;
      const startTime = performance.now();

      setState((prev) => ({ ...prev, isAnimating: true }));

      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(elapsed / durationMs, 1);

        // Ease out cubic
        const ease = 1 - (1 - t) ** 3;
        const current = startAmount + (targetAmount - startAmount) * ease;

        if (gripperRef.current) {
          gripperRef.current.setOpenAmount(current);
        }

        if (t < 1) {
          animFrameRef.current = requestAnimationFrame(step);
        } else {
          // Snap to exact target
          if (gripperRef.current) {
            gripperRef.current.setOpenAmount(targetAmount);
          }
          setState({
            openAmount: targetAmount,
            isAnimating: false,
            label:
              targetAmount === 0
                ? "Closed"
                : targetAmount === 1
                  ? "Open"
                  : "Partial",
          });
        }
      };

      animFrameRef.current = requestAnimationFrame(step);
    },
    [state.openAmount],
  );

  // ── Open fully ────────────────────────────────────────────────────────────

  const open = useCallback(() => {
    animateTo(1, 400);
  }, [animateTo]);

  // ── Close fully ───────────────────────────────────────────────────────────

  const close = useCallback(() => {
    animateTo(0, 400);
  }, [animateTo]);

  // ── Toggle ────────────────────────────────────────────────────────────────

  const toggle = useCallback(() => {
    if (state.openAmount > 0.5) {
      animateTo(0, 400);
    } else {
      animateTo(1, 400);
    }
  }, [state.openAmount, animateTo]);

  return {
    gripperState: state,
    gripperRef,
    registerGripper,
    setOpenAmount,
    open,
    close,
    toggle,
  };
}
