"use client";

import { getPanelById, GROUPS, PANEL_WIDTHS } from "@/config/panelRegistry";

// ─── Props ────────────────────────────────────────────────────────────────────

interface SidebarPanelProps {
  panelId: string;
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function SidebarPanel({
  panelId,
  isOpen,
  onClose,
  children,
}: SidebarPanelProps) {
  const panel = getPanelById(panelId);
  if (!panel) return null;

  const group = GROUPS.find((g) => g.id === panel.group);
  const groupColor = group?.color ?? "#7F77DD";
  const width = PANEL_WIDTHS[panel.width];

  return (
    <>
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to   { transform: translateX(0);   opacity: 1; }
        }
        @keyframes slideOut {
          from { transform: translateX(0);   opacity: 1; }
          to   { transform: translateX(100%); opacity: 0; }
        }
      `}</style>

      <div
        style={{
          position: "fixed",
          right: 52,
          top: 0,
          bottom: 0,
          width,
          minWidth: width,
          zIndex: 90,
          display: "flex",
          flexDirection: "column",
          transform: isOpen ? "translateX(0)" : "translateX(calc(100% + 52px))",
          opacity: isOpen ? 1 : 0,
          transition: isOpen
            ? "transform 0.2s ease-out, opacity 0.2s ease-out"
            : "transform 0.15s ease-in, opacity 0.15s ease-in",
          pointerEvents: isOpen ? "auto" : "none",
          background: "rgba(10,10,10,0.92)",
          backdropFilter: "blur(20px)",
          borderLeft: `1px solid ${groupColor}22`,
          boxShadow: isOpen ? "-8px 0 32px rgba(0,0,0,0.4)" : "none",
          overflowX: "hidden",
        }}
      >
        {/* Panel Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 16px 12px",
            borderBottom: `1px solid ${groupColor}22`,
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {/* Group color dot */}
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: groupColor,
                boxShadow: `0 0 6px ${groupColor}`,
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "#fff",
                letterSpacing: 1,
                textTransform: "uppercase",
              }}
            >
              {panel.label}
            </span>
            {/* Keyboard shortcut badge */}
            <span
              style={{
                fontSize: 9,
                color: "#444",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 4,
                padding: "1px 5px",
                fontFamily: "monospace",
              }}
            >
              {panel.shortcut}
            </span>
          </div>

          {/* Close button */}
          <button
            onClick={onClose}
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              border: "1px solid rgba(255,255,255,0.08)",
              background: "rgba(255,255,255,0.04)",
              color: "rgba(255,255,255,0.4)",
              fontSize: 12,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.15s ease",
              flexShrink: 0,
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "rgba(239,68,68,0.15)";
              (e.currentTarget as HTMLButtonElement).style.color = "#EF4444";
              (e.currentTarget as HTMLButtonElement).style.borderColor =
                "rgba(239,68,68,0.3)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "rgba(255,255,255,0.04)";
              (e.currentTarget as HTMLButtonElement).style.color =
                "rgba(255,255,255,0.4)";
              (e.currentTarget as HTMLButtonElement).style.borderColor =
                "rgba(255,255,255,0.08)";
            }}
          >
            ✕
          </button>
        </div>

        {/* Panel Content — scrollable */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            overflowX: "hidden",
            padding: "12px 16px 20px",
            scrollbarWidth: "thin",
            scrollbarColor: "rgba(127,119,221,0.2) transparent",
            boxSizing: "border-box",
            width: "100%",
          }}
        >
          {children}
        </div>
      </div>
    </>
  );
}
