"use client";

import { useState, useRef, useCallback } from "react";
import {
  PANEL_REGISTRY,
  GROUPS,
  getPanelById,
  GroupId,
} from "@/config/panelRegistry";

// ─── Props ────────────────────────────────────────────────────────────────────

interface SidebarStripProps {
  panelOrder: string[];
  openPanels: Set<string>;
  activePanel: string | null;
  onToggle: (id: string) => void;
  onReorder: (newOrder: string[]) => void;
  onResetOrder: () => void;
  onCloseAll: () => void;
}

// ─── Icon Button ──────────────────────────────────────────────────────────────

interface IconButtonProps {
  panelId: string;
  isOpen: boolean;
  isActive: boolean;
  isDragging: boolean;
  isDropTarget: boolean;
  onToggle: () => void;
  onMouseDown: (e: React.MouseEvent) => void;
}

function IconButton({
  panelId,
  isOpen,
  isActive,
  isDragging,
  isDropTarget,
  onToggle,
  onMouseDown,
}: IconButtonProps) {
  const [hovered, setHovered] = useState(false);
  const [tooltipY, setTooltipY] = useState(0);
  const buttonRef = useRef<HTMLDivElement>(null);
  const panel = getPanelById(panelId);
  if (!panel) return null;

  const groupColor =
    GROUPS.find((g) => g.id === panel.group)?.color ?? "#7F77DD";

  const handleMouseEnter = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setTooltipY(rect.top + rect.height / 2);
    }
    setHovered(true);
  };

  return (
    <div style={{ position: "relative" }}>
      {/* Drop indicator */}
      {isDropTarget && (
        <div
          style={{
            position: "absolute",
            top: -2,
            left: 8,
            right: 8,
            height: 2,
            background: "#7F77DD",
            borderRadius: 1,
            zIndex: 10,
          }}
        />
      )}

      {/* Tooltip — fixed position to escape overflow clipping */}
      {hovered && !isDragging && (
        <div
          style={{
            position: "fixed",
            right: 60,
            top: tooltipY,
            transform: "translateY(-50%)",
            background: "rgba(10,10,10,0.95)",
            border: "1px solid rgba(127,119,221,0.3)",
            borderRadius: 8,
            padding: "6px 10px",
            whiteSpace: "nowrap",
            zIndex: 9999,
            pointerEvents: "none",
            display: "flex",
            alignItems: "center",
            gap: 8,
            boxShadow: "0 4px 20px rgba(0,0,0,0.6)",
          }}
        >
          <span style={{ fontSize: 12, color: "#fff", fontWeight: 600 }}>
            {panel.label}
          </span>
          <span
            style={{
              fontSize: 10,
              color: "#aaa",
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 4,
              padding: "1px 5px",
              fontFamily: "monospace",
            }}
          >
            {panel.shortcut}
          </span>
          {/* Arrow pointing right */}
          <div
            style={{
              position: "absolute",
              right: -5,
              top: "50%",
              transform: "translateY(-50%)",
              width: 0,
              height: 0,
              borderTop: "5px solid transparent",
              borderBottom: "5px solid transparent",
              borderLeft: "5px solid rgba(127,119,221,0.3)",
            }}
          />
        </div>
      )}

      {/* Icon Button */}
      <div
        ref={buttonRef}
        onClick={onToggle}
        onMouseDown={onMouseDown}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={() => setHovered(false)}
        style={{
          width: 44,
          height: 44,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: isDragging ? "grabbing" : "pointer",
          borderRadius: 10,
          margin: "2px 4px",
          position: "relative",
          background: isActive
            ? `${groupColor}25`
            : hovered
              ? "rgba(255,255,255,0.06)"
              : "transparent",
          border: isActive
            ? `1px solid ${groupColor}44`
            : "1px solid transparent",
          transition: "all 0.15s ease",
          opacity: isDragging ? 0.3 : 1,
          transform: isDragging ? "scale(0.95)" : "scale(1)",
          boxShadow: isActive ? `0 0 12px ${groupColor}22` : "none",
        }}
      >
        {/* Left accent line when active */}
        {isActive && (
          <div
            style={{
              position: "absolute",
              left: -4,
              top: "20%",
              height: "60%",
              width: 2,
              background: groupColor,
              borderRadius: 1,
            }}
          />
        )}

        <span
          style={{
            fontSize: 18,
            opacity: isOpen ? 1 : 0.4,
            transition: "opacity 0.15s ease",
            lineHeight: 1,
          }}
        >
          {panel.icon}
        </span>

        {/* Open indicator dot */}
        {isOpen && (
          <div
            style={{
              position: "absolute",
              bottom: 4,
              left: "50%",
              transform: "translateX(-50%)",
              width: 4,
              height: 4,
              borderRadius: "50%",
              background: groupColor,
              boxShadow: `0 0 4px ${groupColor}`,
            }}
          />
        )}
      </div>
    </div>
  );
}

// ─── Group Divider ────────────────────────────────────────────────────────────

function GroupDivider({ groupId }: { groupId: GroupId }) {
  const group = GROUPS.find((g) => g.id === groupId);
  if (!group) return null;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "4px 8px",
        margin: "2px 0",
      }}
    >
      <div
        style={{
          height: 1,
          flex: 1,
          background: `${group.color}33`,
          borderRadius: 1,
        }}
      />
    </div>
  );
}

// ─── Main SidebarStrip ────────────────────────────────────────────────────────

export default function SidebarStrip({
  panelOrder,
  openPanels,
  activePanel,
  onToggle,
  onReorder,
  onResetOrder,
  onCloseAll,
}: SidebarStripProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const dragStartY = useRef(0);
  const isDraggingRef = useRef(false);

  // ─── Drag reorder logic ───────────────────────────────────────────────────

  const handleMouseDown = useCallback(
    (index: number) => (e: React.MouseEvent) => {
      e.preventDefault();
      dragStartY.current = e.clientY;
      isDraggingRef.current = false;

      const onMouseMove = (ev: MouseEvent) => {
        if (Math.abs(ev.clientY - dragStartY.current) > 5) {
          isDraggingRef.current = true;
          setDragIndex(index);
        }

        if (!isDraggingRef.current || !stripRef.current) return;

        // Find which index mouse is over
        const icons = stripRef.current.querySelectorAll("[data-icon-index]");
        let newHover = index;

        icons.forEach((icon, i) => {
          const rect = icon.getBoundingClientRect();
          const mid = rect.top + rect.height / 2;
          if (ev.clientY > mid) newHover = i + 1;
        });

        setHoverIndex(Math.min(newHover, panelOrder.length - 1));
      };

      const onMouseUp = () => {
        if (
          isDraggingRef.current &&
          dragIndex !== null &&
          hoverIndex !== null &&
          hoverIndex !== dragIndex
        ) {
          // Commit reorder
          const newOrder = [...panelOrder];
          const [moved] = newOrder.splice(dragIndex, 1);
          newOrder.splice(hoverIndex, 0, moved);
          onReorder(newOrder);
        }

        setDragIndex(null);
        setHoverIndex(null);
        isDraggingRef.current = false;

        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    },
    [dragIndex, hoverIndex, panelOrder, onReorder],
  );

  // ─── Render grouped icons ─────────────────────────────────────────────────

  const renderIcons = () => {
    const elements: React.ReactNode[] = [];
    let lastGroup: GroupId | null = null;

    panelOrder.forEach((id, index) => {
      const panel = getPanelById(id);
      if (!panel) return;

      // Insert group divider when group changes
      if (panel.group !== lastGroup) {
        if (lastGroup !== null) {
          elements.push(
            <GroupDivider
              key={`divider-${panel.group}-${index}`}
              groupId={panel.group}
            />,
          );
        }
        lastGroup = panel.group;
      }

      elements.push(
        <div
          key={id}
          data-icon-index={index}
          data-tutorial-id={`sidebar-icon-${id}`}
        >
          <IconButton
            panelId={id}
            isOpen={openPanels.has(id)}
            isActive={activePanel === id}
            isDragging={dragIndex === index}
            isDropTarget={
              hoverIndex === index && dragIndex !== null && dragIndex !== index
            }
            onToggle={() => {
              if (!isDraggingRef.current) onToggle(id);
            }}
            onMouseDown={handleMouseDown(index)}
          />
        </div>,
      );
    });

    return elements;
  };

  return (
    <>
      <style>{`
        .sidebar-scroll::-webkit-scrollbar { display: none; }
      `}</style>
      <div
        ref={stripRef}
        style={{
          position: "fixed",
          right: 0,
          top: 0,
          bottom: 0,
          width: 52,
          background: "rgba(10,10,10,0.90)",
          backdropFilter: "blur(20px)",
          borderLeft: "1px solid rgba(255,255,255,0.06)",
          zIndex: 100,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          paddingTop: 60,
          paddingBottom: 12,
          gap: 0,
        }}
      >
        {/* Panel icons */}
        <div
          className="sidebar-scroll"
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            width: "100%",
            overflowY: "auto",
            overflowX: "hidden",
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >
          {renderIcons()}
        </div>

        {/* Bottom controls — always fixed position */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 6,
            alignItems: "center",
            paddingTop: 8,
            borderTop: "1px solid rgba(255,255,255,0.04)",
          }}
        >
          {/* Close all — only visible when panels open */}
          <button
            onClick={onCloseAll}
            title="Close all panels"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.08)",
              background:
                openPanels.size > 0 ? "rgba(239,68,68,0.1)" : "transparent",
              color:
                openPanels.size > 0
                  ? "rgba(239,68,68,0.6)"
                  : "rgba(255,255,255,0.1)",
              fontSize: 11,
              cursor: openPanels.size > 0 ? "pointer" : "default",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s ease",
            }}
          >
            ✕
          </button>

          {/* Reset order */}
          <button
            onClick={onResetOrder}
            title="Reset panel order"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.08)",
              background: "transparent",
              color: "rgba(255,255,255,0.2)",
              fontSize: 12,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ↺
          </button>
        </div>
      </div>
    </>
  );
}
