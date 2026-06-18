"use client";

import { Challenge, DIFFICULTY_COLORS } from "@/config/challengeContent";

// ─── Props ────────────────────────────────────────────────────────────────────

interface ChallengePanelProps {
  activeChallenge: Challenge | null;
  goalText: string;
  progress: number;
  isSolved: boolean;
  score: { totalSolved: number; bestStreak: number; currentStreak: number };
  allChallenges: Challenge[];
  onStart: (id: string) => void;
  onExit: () => void;
  onReroll: () => void;
  onOpenPanel?: (panelId: string) => void;
}

// ─── Challenge List Item ──────────────────────────────────────────────────────

function ChallengeListItem({
  challenge,
  onStart,
}: {
  challenge: Challenge;
  onStart: () => void;
}) {
  const color = DIFFICULTY_COLORS[challenge.difficulty];
  return (
    <button
      onClick={onStart}
      style={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 12px",
        borderRadius: 10,
        border: "1px solid rgba(255,255,255,0.07)",
        background: "rgba(255,255,255,0.02)",
        cursor: "pointer",
        textAlign: "left",
        marginBottom: 8,
      }}
    >
      <span style={{ fontSize: 18 }}>{challenge.icon}</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#fff" }}>
          {challenge.title}
        </div>
        <div
          style={{ fontSize: 9, color: "#666", marginTop: 2, lineHeight: 1.4 }}
        >
          {challenge.description}
        </div>
      </div>
      <span
        style={{
          fontSize: 9,
          fontWeight: 700,
          color,
          background: `${color}1a`,
          border: `1px solid ${color}44`,
          borderRadius: 6,
          padding: "2px 8px",
          flexShrink: 0,
        }}
      >
        {challenge.difficulty}
      </span>
    </button>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function ChallengePanel({
  activeChallenge,
  goalText,
  progress,
  isSolved,
  score,
  allChallenges,
  onStart,
  onExit,
  onReroll,
  onOpenPanel,
}: ChallengePanelProps) {
  return (
    <div style={{ width: "100%", userSelect: "none" }}>
      {/* Score footer-style summary at top */}
      <div
        style={{
          display: "flex",
          gap: 8,
          marginBottom: 14,
        }}
      >
        <div
          style={{
            flex: 1,
            background: "rgba(255,255,255,0.03)",
            borderRadius: 10,
            padding: "8px 10px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 9, color: "#666" }}>Solved</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#1D9E75" }}>
            {score.totalSolved}
          </div>
        </div>
        <div
          style={{
            flex: 1,
            background: "rgba(255,255,255,0.03)",
            borderRadius: 10,
            padding: "8px 10px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 9, color: "#666" }}>Streak</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#FBBF24" }}>
            {score.currentStreak}
          </div>
        </div>
        <div
          style={{
            flex: 1,
            background: "rgba(255,255,255,0.03)",
            borderRadius: 10,
            padding: "8px 10px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 9, color: "#666" }}>Best</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#7F77DD" }}>
            {score.bestStreak}
          </div>
        </div>
      </div>

      {!activeChallenge ? (
        <>
          <div
            style={{
              fontSize: 10,
              color: "#666",
              letterSpacing: 1,
              textTransform: "uppercase",
              marginBottom: 10,
            }}
          >
            Pick a Challenge
          </div>
          {allChallenges.map((c) => (
            <ChallengeListItem
              key={c.id}
              challenge={c}
              onStart={() => onStart(c.id)}
            />
          ))}
        </>
      ) : (
        <>
          {/* Active challenge card */}
          <div
            style={{
              background: isSolved
                ? "rgba(29,158,117,0.08)"
                : "rgba(255,255,255,0.03)",
              border: `1px solid ${isSolved ? "rgba(29,158,117,0.4)" : "rgba(255,255,255,0.08)"}`,
              borderRadius: 12,
              padding: "12px 14px",
              marginBottom: 12,
              transition: "all 0.3s ease",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 8,
              }}
            >
              <span style={{ fontSize: 18 }}>{activeChallenge.icon}</span>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>
                {activeChallenge.title}
              </div>
              <span
                style={{
                  marginLeft: "auto",
                  fontSize: 9,
                  fontWeight: 700,
                  color: DIFFICULTY_COLORS[activeChallenge.difficulty],
                  background: `${DIFFICULTY_COLORS[activeChallenge.difficulty]}1a`,
                  borderRadius: 6,
                  padding: "2px 8px",
                }}
              >
                {activeChallenge.difficulty}
              </span>
            </div>

            <div
              style={{
                fontSize: 11,
                color: "#aaa",
                marginBottom: 10,
                lineHeight: 1.4,
              }}
            >
              {goalText}
            </div>

            {/* Progress bar */}
            <div style={{ marginBottom: 4 }}>
              <div
                style={{
                  background: "rgba(255,255,255,0.06)",
                  borderRadius: 6,
                  height: 8,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${progress * 100}%`,
                    height: "100%",
                    background: isSolved ? "#1D9E75" : "#7F77DD",
                    borderRadius: 6,
                    transition: "width 0.15s ease, background 0.3s ease",
                  }}
                />
              </div>
            </div>
            <div style={{ fontSize: 9, color: "#555", textAlign: "right" }}>
              {(progress * 100).toFixed(0)}%
            </div>

            {/* Suggested panel hint */}
            {activeChallenge.requiresPanel && onOpenPanel && (
              <button
                onClick={() => onOpenPanel(activeChallenge.requiresPanel!)}
                style={{
                  marginTop: 8,
                  fontSize: 10,
                  padding: "5px 10px",
                  borderRadius: 8,
                  border: "1px solid rgba(127,119,221,0.3)",
                  background: "rgba(127,119,221,0.1)",
                  color: "#7F77DD",
                  cursor: "pointer",
                }}
              >
                Open related panel →
              </button>
            )}
          </div>

          {/* Success banner */}
          {isSolved && (
            <div
              style={{
                background: "rgba(29,158,117,0.12)",
                border: "1px solid rgba(29,158,117,0.4)",
                borderRadius: 10,
                padding: "10px 12px",
                marginBottom: 12,
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 700, color: "#1D9E75" }}>
                ✓ Challenge Solved!
              </div>
              <div style={{ fontSize: 9, color: "#888", marginTop: 2 }}>
                Streak: {score.currentStreak}
              </div>
            </div>
          )}

          {/* Controls */}
          <div style={{ display: "flex", gap: 6 }}>
            <button
              onClick={onReroll}
              style={{
                flex: 1,
                fontSize: 11,
                fontWeight: 600,
                padding: "8px 0",
                borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.1)",
                background: "rgba(255,255,255,0.04)",
                color: "#aaa",
                cursor: "pointer",
              }}
            >
              🎲 Reroll
            </button>
            <button
              onClick={onExit}
              style={{
                flex: 1,
                fontSize: 11,
                fontWeight: 700,
                padding: "8px 0",
                borderRadius: 8,
                border: "1px solid rgba(127,119,221,0.4)",
                background: "rgba(127,119,221,0.15)",
                color: "#7F77DD",
                cursor: "pointer",
              }}
            >
              {isSolved ? "Next Challenge →" : "✕ Exit"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
