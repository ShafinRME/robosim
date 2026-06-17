/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useState, useEffect, useRef } from "react";
import { TutorialStep, Tutorial } from "@/config/tutorialContent";

// ─── Props ────────────────────────────────────────────────────────────────────

interface TutorialOverlayProps {
  activeTutorial: Tutorial | null;
  currentStep: TutorialStep | null;
  stepIndex: number;
  totalSteps: number;
  isStepValid: boolean;
  onNext: () => void;
  onPrev: () => void;
  onExit: () => void;
}

// ─── Helper: find target rect ─────────────────────────────────────────────────

function useTargetRect(selector: string | undefined) {
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!selector || selector === "center") {
      setRect(null);
      return;
    }

    const update = () => {
      const el = document.querySelector(`[data-tutorial-id="${selector}"]`);
      if (el) {
        setRect(el.getBoundingClientRect());
      } else {
        setRect(null);
      }
    };

    update();
    // Re-measure on resize and shortly after (panels animate open)
    window.addEventListener("resize", update);
    const t1 = setTimeout(update, 150);
    const t2 = setTimeout(update, 350);

    return () => {
      window.removeEventListener("resize", update);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [selector]);

  return rect;
}

// ─── Main Overlay ──────────────────────────────────────────────────────────────

export default function TutorialOverlay({
  activeTutorial,
  currentStep,
  stepIndex,
  totalSteps,
  isStepValid,
  onNext,
  onPrev,
  onExit,
}: TutorialOverlayProps) {
  const rect = useTargetRect(currentStep?.targetSelector);

  if (!activeTutorial || !currentStep) return null;

  const PAD = 8;
  const hasSpotlight = !!rect;

  // ── Card position based on placement ──────────────────────────────────────

  let cardStyle: React.CSSProperties = {
    position: "fixed",
    zIndex: 10001,
    width: 320,
  };

  if (!rect || currentStep.placement === "center") {
    cardStyle = {
      ...cardStyle,
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
    };
  } else {
    const { top, bottom, left, right } = rect;
    const CARD_HEIGHT_EST = 280;
    const viewportH = typeof window !== "undefined" ? window.innerHeight : 800;
    const viewportW = typeof window !== "undefined" ? window.innerWidth : 1200;

    // Clamp vertical position so the card always fits on screen
    const clampedTop = Math.min(
      Math.max(16, top),
      viewportH - CARD_HEIGHT_EST - 16,
    );

    switch (currentStep.placement) {
      case "right": {
        const leftPos = Math.min(right + 16, viewportW - 336);
        cardStyle = { ...cardStyle, top: clampedTop, left: leftPos };
        break;
      }
      case "left": {
        const leftPos = Math.max(16, left - 336);
        cardStyle = { ...cardStyle, top: clampedTop, left: leftPos };
        break;
      }
      case "top":
        cardStyle = {
          ...cardStyle,
          top: Math.max(16, top - 16),
          left: Math.min(left, viewportW - 336),
          transform: "translateY(-100%)",
        };
        break;
      case "bottom":
      default:
        cardStyle = {
          ...cardStyle,
          top: Math.min(bottom + 16, viewportH - CARD_HEIGHT_EST - 16),
          left: Math.min(Math.max(16, left), viewportW - 336),
        };
        break;
    }
  }

  return (
    <>
      {/* Dimming overlay with spotlight cutout via SVG mask */}
      <svg
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          zIndex: 10000,
          pointerEvents: "none",
        }}
      >
        <defs>
          <mask id="tutorial-spotlight-mask">
            <rect width="100%" height="100%" fill="white" />
            {hasSpotlight && rect && (
              <rect
                x={rect.left - PAD}
                y={rect.top - PAD}
                width={rect.width + PAD * 2}
                height={rect.height + PAD * 2}
                rx={10}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(0,0,0,0.72)"
          mask="url(#tutorial-spotlight-mask)"
        />
        {hasSpotlight && rect && (
          <rect
            x={rect.left - PAD}
            y={rect.top - PAD}
            width={rect.width + PAD * 2}
            height={rect.height + PAD * 2}
            rx={10}
            fill="none"
            stroke="#7F77DD"
            strokeWidth={2}
          />
        )}
      </svg>

      {/* Instruction card */}
      <div
        style={{
          ...cardStyle,
          background: "rgba(15,15,20,0.97)",
          backdropFilter: "blur(20px)",
          border: "1px solid rgba(127,119,221,0.35)",
          borderRadius: 16,
          padding: "18px 20px",
          boxShadow: "0 12px 40px rgba(0,0,0,0.5)",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 16 }}>{activeTutorial.icon}</span>
            <span
              style={{
                fontSize: 11,
                color: "#7F77DD",
                fontWeight: 700,
                letterSpacing: 0.5,
              }}
            >
              {activeTutorial.title}
            </span>
          </div>
          <button
            onClick={onExit}
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 6,
              color: "#888",
              width: 22,
              height: 22,
              fontSize: 11,
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>

        {/* Progress dots */}
        <div style={{ display: "flex", gap: 4, marginBottom: 12 }}>
          {Array.from({ length: totalSteps }, (_, i) => (
            <div
              key={i}
              style={{
                flex: 1,
                height: 3,
                borderRadius: 2,
                background:
                  i <= stepIndex ? "#7F77DD" : "rgba(255,255,255,0.08)",
                transition: "background 0.2s ease",
              }}
            />
          ))}
        </div>

        {/* Step content */}
        <div
          style={{
            fontSize: 13,
            fontWeight: 700,
            color: "#fff",
            marginBottom: 6,
          }}
        >
          {currentStep.title}
        </div>
        <div
          style={{
            fontSize: 12,
            color: "#aaa",
            lineHeight: 1.5,
            marginBottom: 14,
          }}
        >
          {currentStep.body}
        </div>

        {/* Validation hint */}
        {!isStepValid && currentStep.validation !== "manual" && (
          <div
            style={{
              fontSize: 10,
              color: "#FBBF24",
              background: "rgba(251,191,36,0.1)",
              border: "1px solid rgba(251,191,36,0.25)",
              borderRadius: 8,
              padding: "6px 10px",
              marginBottom: 12,
            }}
          >
            👉 Complete the action above to continue
          </div>
        )}

        {/* Controls */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: 10, color: "#555" }}>
            Step {stepIndex + 1} / {totalSteps}
          </span>
          <div style={{ display: "flex", gap: 6 }}>
            {stepIndex > 0 && (
              <button
                onClick={onPrev}
                style={{
                  fontSize: 11,
                  padding: "6px 12px",
                  borderRadius: 8,
                  border: "1px solid rgba(255,255,255,0.12)",
                  background: "rgba(255,255,255,0.04)",
                  color: "#aaa",
                  cursor: "pointer",
                }}
              >
                ← Back
              </button>
            )}
            <button
              onClick={onNext}
              disabled={!isStepValid}
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: "6px 16px",
                borderRadius: 8,
                border: "1px solid rgba(127,119,221,0.5)",
                background: isStepValid
                  ? "rgba(127,119,221,0.85)"
                  : "rgba(127,119,221,0.15)",
                color: isStepValid ? "#fff" : "#666",
                cursor: isStepValid ? "pointer" : "not-allowed",
              }}
            >
              {stepIndex >= totalSteps - 1 ? "Finish ✓" : "Next →"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
