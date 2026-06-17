"use client";

import { useMemo } from "react";
import katex from "katex";

// ─── Props ────────────────────────────────────────────────────────────────────

interface MathBlockProps {
  latex: string;
  displayMode?: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function MathBlock({
  latex,
  displayMode = true,
}: MathBlockProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        output: "html",
      });
    } catch {
      return null;
    }
  }, [latex, displayMode]);

  if (!html) {
    return (
      <div
        style={{
          fontSize: 10,
          color: "#EF4444",
          fontFamily: "monospace",
          padding: "6px 8px",
          background: "rgba(239,68,68,0.08)",
          borderRadius: 6,
        }}
      >
        ⚠ Could not render formula
      </div>
    );
  }

  return (
    <div
      style={{
        color: "#e8e8e8",
        overflowX: "auto",
        padding: displayMode ? "8px 4px" : "0",
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
