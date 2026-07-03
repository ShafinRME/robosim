import Link from "next/link";

interface TutorialProgressCardProps {
  tutorialProgress: {
    tutorial_number: number;
    completed_at: string | null;
    score: number | null;
  }[];
}

const TOTAL_TUTORIALS = 10;

export default function TutorialProgressCard({
  tutorialProgress,
}: TutorialProgressCardProps) {
  const completedCount = tutorialProgress.filter((t) => t.completed_at).length;
  const pct = Math.round((completedCount / TOTAL_TUTORIALS) * 100);

  const completedSet = new Set(
    tutorialProgress
      .filter((t) => t.completed_at)
      .map((t) => t.tutorial_number),
  );

  return (
    <div
      style={{
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.07)",
        borderRadius: 16,
        padding: "24px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 16,
        }}
      >
        <h3 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}>
          📚 Tutorial Progress
        </h3>
        <span style={{ fontSize: 13, fontWeight: 700, color: "#1D9E75" }}>
          {completedCount}/{TOTAL_TUTORIALS}
        </span>
      </div>

      {/* Progress bar */}
      <div
        style={{
          height: 6,
          borderRadius: 3,
          background: "rgba(255,255,255,0.06)",
          overflow: "hidden",
          marginBottom: 16,
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            background: "linear-gradient(90deg, #1D9E75, #378ADD)",
            borderRadius: 3,
            transition: "width 0.3s ease",
          }}
        />
      </div>

      {/* Mini dots grid */}
      <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
        {Array.from({ length: TOTAL_TUTORIALS }, (_, i) => i + 1).map((n) => (
          <div
            key={n}
            title={`Tutorial ${n}${completedSet.has(n) ? " — completed" : ""}`}
            style={{
              flex: 1,
              height: 6,
              borderRadius: 3,
              background: completedSet.has(n)
                ? "#1D9E75"
                : "rgba(255,255,255,0.08)",
            }}
          />
        ))}
      </div>

      {completedCount === 0 ? (
        <p
          style={{
            fontSize: 12,
            color: "rgba(255,255,255,0.4)",
            marginBottom: 14,
          }}
        >
          You haven`&apos;`t started any tutorials yet. Begin with Tutorial 1 to
          learn the basics.
        </p>
      ) : (
        <p
          style={{
            fontSize: 12,
            color: "rgba(255,255,255,0.4)",
            marginBottom: 14,
          }}
        >
          {completedCount === TOTAL_TUTORIALS
            ? "All tutorials completed! 🎉"
            : `Keep going — ${TOTAL_TUTORIALS - completedCount} tutorials remaining.`}
        </p>
      )}

      <Link
        href="/tutorials"
        style={{
          display: "inline-block",
          padding: "8px 18px",
          borderRadius: 9,
          border: "1px solid rgba(29,158,117,0.35)",
          background: "rgba(29,158,117,0.08)",
          color: "#1D9E75",
          fontSize: 13,
          fontWeight: 600,
          textDecoration: "none",
        }}
      >
        {completedCount === 0 ? "Start Learning" : "Continue Tutorials"}
      </Link>
    </div>
  );
}
