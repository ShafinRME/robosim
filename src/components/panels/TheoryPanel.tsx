/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useState, useEffect, useMemo } from "react";
import {
  THEORY_TOPICS,
  getTopicByPanel,
  TheoryTopic,
  FormulaBlock,
} from "@/config/theoryContent";
import MathBlock from "@/components/theory/MathBlock";

// ─── Props ────────────────────────────────────────────────────────────────────

interface TheoryPanelProps {
  activePanelId: string | null;
}

// ─── Formula Card ─────────────────────────────────────────────────────────────

function FormulaCard({ formula }: { formula: FormulaBlock }) {
  return (
    <div
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.06)",
        borderRadius: 10,
        padding: "10px 12px",
        marginBottom: 10,
      }}
    >
      <div
        style={{
          fontSize: 10,
          color: "#7F77DD",
          fontWeight: 700,
          marginBottom: 6,
          letterSpacing: 0.5,
        }}
      >
        {formula.label}
      </div>

      <div
        style={{
          background: "rgba(0,0,0,0.25)",
          borderRadius: 8,
          padding: "8px 10px",
          marginBottom: 8,
        }}
      >
        <MathBlock
          latex={formula.latex}
          displayMode={formula.displayMode ?? true}
        />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {formula.symbols.map((s, i) => (
          <div
            key={i}
            style={{ display: "flex", gap: 8, alignItems: "flex-start" }}
          >
            <div style={{ flexShrink: 0, minWidth: 44 }}>
              <MathBlock latex={s.symbol} displayMode={false} />
            </div>
            <span
              style={{
                fontSize: 10,
                color: "#888",
                lineHeight: 1.4,
                paddingTop: 1,
              }}
            >
              {s.meaning}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Topic Accordion ──────────────────────────────────────────────────────────

function TopicAccordion({
  topic,
  isOpen,
  onToggle,
}: {
  topic: TheoryTopic;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      style={{
        marginBottom: 8,
        borderRadius: 12,
        border: `1px solid ${isOpen ? "rgba(127,119,221,0.3)" : "rgba(255,255,255,0.06)"}`,
        background: isOpen ? "rgba(127,119,221,0.04)" : "transparent",
        overflow: "hidden",
        transition: "all 0.2s ease",
      }}
    >
      <button
        onClick={onToggle}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 12px",
          background: "transparent",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
        }}
      >
        <span style={{ fontSize: 16 }}>{topic.icon}</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#fff" }}>
            {topic.title}
          </div>
          <div style={{ fontSize: 9, color: "#666", marginTop: 1 }}>
            {topic.summary}
          </div>
        </div>
        <span
          style={{
            fontSize: 11,
            color: "#7F77DD",
            transform: isOpen ? "rotate(180deg)" : "none",
            transition: "transform 0.2s ease",
          }}
        >
          ▾
        </span>
      </button>

      {isOpen && (
        <div style={{ padding: "0 12px 12px" }}>
          {topic.formulas.map((f, i) => (
            <FormulaCard key={i} formula={f} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function TheoryPanel({ activePanelId }: TheoryPanelProps) {
  const [openTopics, setOpenTopics] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");

  // Auto-expand the topic related to whatever sidebar panel is currently active
  useEffect(() => {
    if (!activePanelId) return;
    const related = getTopicByPanel(activePanelId);
    if (related) {
      setOpenTopics((prev) => new Set(prev).add(related.id));
    }
  }, [activePanelId]);

  const toggleTopic = (id: string) => {
    setOpenTopics((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredTopics = useMemo(() => {
    if (!search.trim()) return THEORY_TOPICS;
    const q = search.toLowerCase();
    return THEORY_TOPICS.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q),
    );
  }, [search]);

  return (
    <div style={{ width: "100%", userSelect: "none" }}>
      {/* Search box */}
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search formulas..."
        style={{
          width: "100%",
          padding: "8px 12px",
          marginBottom: 12,
          borderRadius: 8,
          border: "1px solid rgba(255,255,255,0.1)",
          background: "rgba(255,255,255,0.04)",
          color: "#ddd",
          fontSize: 11,
          outline: "none",
        }}
      />

      {filteredTopics.map((topic) => (
        <TopicAccordion
          key={topic.id}
          topic={topic}
          isOpen={openTopics.has(topic.id)}
          onToggle={() => toggleTopic(topic.id)}
        />
      ))}

      {filteredTopics.length === 0 && (
        <div
          style={{
            textAlign: "center",
            padding: 20,
            fontSize: 11,
            color: "#555",
          }}
        >
          No formulas match &quot;{search}&quot;
        </div>
      )}
    </div>
  );
}
