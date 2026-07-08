"use client";

import Link from "next/link";

interface TutorialWithState {
  number: number;
  title: string;
  description: string;
  estimatedMinutes: number;
  icon: string;
  isCompleted: boolean;
  isUnlocked: boolean;
  score: number | null;
}

interface TutorialGridProps {
  tutorials: TutorialWithState[];
}

export default function TutorialGrid({ tutorials }: TutorialGridProps) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
        gap: 16,
      }}
    >
      {tutorials.map((t) => {
        const cardContent = (
          <div
            style={{
              background: t.isCompleted
                ? "rgba(29,158,117,0.06)"
                : t.isUnlocked
                  ? "rgba(255,255,255,0.02)"
                  : "rgba(255,255,255,0.015)",
              border: `1px solid ${
                t.isCompleted
                  ? "rgba(29,158,117,0.25)"
                  : t.isUnlocked
                    ? "rgba(127,119,221,0.2)"
                    : "rgba(255,255,255,0.06)"
              }`,
              borderRadius: 16,
              padding: "20px",
              height: "100%",
              boxSizing: "border-box",
              opacity: t.isUnlocked ? 1 : 0.5,
              cursor: t.isUnlocked ? "pointer" : "not-allowed",
              transition: "all 0.2s ease",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: 12,
              }}
            >
              <div
                style={{
                  fontSize: 28,
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: "rgba(127,119,221,0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {t.isUnlocked ? t.icon : "🔒"}
              </div>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: "rgba(255,255,255,0.3)",
                  letterSpacing: 0.5,
                }}
              >
                TUTORIAL {t.number}
              </span>
            </div>

            <h3
              style={{
                fontSize: 15,
                fontWeight: 700,
                color: "#fff",
                margin: "0 0 8px",
              }}
            >
              {t.title}
            </h3>
            <p
              style={{
                fontSize: 12,
                color: "rgba(255,255,255,0.45)",
                lineHeight: 1.6,
                margin: "0 0 16px",
                flexGrow: 1,
              }}
            >
              {t.description}
            </p>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                paddingTop: 12,
                borderTop: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>
                ⏱ {t.estimatedMinutes} min
              </span>
              {t.isCompleted ? (
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#1D9E75",
                  }}
                >
                  ✓ Completed{t.score !== null ? ` — ${t.score}%` : ""}
                </span>
              ) : t.isUnlocked ? (
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#7F77DD",
                  }}
                >
                  Start →
                </span>
              ) : (
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: "rgba(255,255,255,0.3)",
                  }}
                >
                  Locked
                </span>
              )}
            </div>
          </div>
        );

        return t.isUnlocked ? (
          <Link
            key={t.number}
            href={`/tutorials/${t.number}`}
            style={{ textDecoration: "none" }}
          >
            {cardContent}
          </Link>
        ) : (
          <div key={t.number}>{cardContent}</div>
        );
      })}
    </div>
  );
}
