"use client";

import { useState } from "react";
import { TUTORIALS } from "@/config/tutorialContent";

interface TutorialLauncherProps {
  onStart: (tutorialId: string) => void;
  isTutorialCompleted: (id: string) => boolean;
  isActive: boolean;
  inline?: boolean;
}

export default function TutorialLauncher({
  onStart,
  isTutorialCompleted,
  isActive,
  inline = false,
}: TutorialLauncherProps) {
  const [open, setOpen] = useState(false);

  if (isActive) return null;

  return (
    <div
      style={
        inline
          ? { position: "relative" }
          : { position: "absolute", top: 18, left: 18, zIndex: 60 }
      }
    >
      <button
        onClick={() => setOpen((v) => !v)}
        data-tutorial-id="tutorial-launcher"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 12px",
          borderRadius: 999,
          border: "1px solid rgba(127,119,221,0.4)",
          background: "rgba(127,119,221,0.15)",
          color: "#7F77DD",
          fontSize: 10,
          fontWeight: 600,
          cursor: "pointer",
          whiteSpace: "nowrap",
        }}
      >
        🎓 Tutorials
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: inline ? 0 : "auto",
            marginTop: 0,
            width: 260,
            background: "rgba(10,10,10,0.95)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgba(127,119,221,0.25)",
            borderRadius: 12,
            padding: 8,
            boxShadow: "0 12px 32px rgba(0,0,0,0.5)",
          }}
        >
          {TUTORIALS.map((t) => {
            const done = isTutorialCompleted(t.id);
            return (
              <button
                key={t.id}
                onClick={() => {
                  onStart(t.id);
                  setOpen(false);
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "8px 10px",
                  borderRadius: 8,
                  border: "1px solid rgba(255,255,255,0.06)",
                  background: "rgba(255,255,255,0.03)",
                  color: "#ddd",
                  fontSize: 11,
                  textAlign: "left",
                  cursor: "pointer",
                  marginBottom: 6,
                }}
              >
                <span style={{ fontSize: 16 }}>{t.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, color: "#fff" }}>
                    {t.title}
                  </div>
                  <div style={{ fontSize: 9, color: "#666" }}>
                    {t.description}
                  </div>
                </div>
                {done && (
                  <span style={{ color: "#1D9E75", fontSize: 12 }}>✓</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
