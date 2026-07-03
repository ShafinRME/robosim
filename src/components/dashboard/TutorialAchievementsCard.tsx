interface TutorialAchievementsCardProps {
  tutorialProgress: {
    tutorial_number: number;
    completed_at: string | null;
    score: number | null;
  }[];
}

const TUTORIAL_NAMES: Record<number, string> = {
  1: "Meet the Robot",
  2: "Forward Kinematics",
  3: "Inverse Kinematics",
  4: "DH Parameters",
  5: "Singularity",
  6: "Trajectory Planning",
  7: "Sensor Simulation",
  8: "Multi-Robot",
  9: "URDF Import",
  10: "Capstone Design",
};

export default function TutorialAchievementsCard({
  tutorialProgress,
}: TutorialAchievementsCardProps) {
  const completed = tutorialProgress.filter(
    (t) => t.completed_at && t.score !== null,
  );
  const avgScore =
    completed.length > 0
      ? Math.round(
          completed.reduce((sum, t) => sum + (t.score ?? 0), 0) /
            completed.length,
        )
      : null;

  const bestTutorial =
    completed.length > 0
      ? completed.reduce((best, t) =>
          (t.score ?? 0) > (best.score ?? 0) ? t : best,
        )
      : null;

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
          gap: 10,
          marginBottom: 16,
        }}
      >
        <span style={{ fontSize: 20 }}>🏆</span>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}>
          Tutorial Achievements
        </h3>
      </div>

      {completed.length === 0 ? (
        <p style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
          Complete a tutorial with a passing score to see your achievements
          here.
        </p>
      ) : (
        <>
          <div style={{ display: "flex", gap: 24, marginBottom: 16 }}>
            <div>
              <div
                style={{
                  fontSize: 24,
                  fontWeight: 800,
                  color: "#1D9E75",
                  fontVariantNumeric: "tabular-nums",
                  lineHeight: 1,
                  marginBottom: 4,
                }}
              >
                {avgScore}%
              </div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>
                Average Score
              </div>
            </div>
            {bestTutorial && (
              <div>
                <div
                  style={{
                    fontSize: 24,
                    fontWeight: 800,
                    color: "#FBBF24",
                    fontVariantNumeric: "tabular-nums",
                    lineHeight: 1,
                    marginBottom: 4,
                  }}
                >
                  {bestTutorial.score}%
                </div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>
                  Best:{" "}
                  {TUTORIAL_NAMES[bestTutorial.tutorial_number] ??
                    `Tutorial ${bestTutorial.tutorial_number}`}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {completed.slice(0, 3).map((t) => (
              <div
                key={t.tutorial_number}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "6px 10px",
                  borderRadius: 8,
                  background: "rgba(255,255,255,0.015)",
                }}
              >
                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
                  {TUTORIAL_NAMES[t.tutorial_number] ??
                    `Tutorial ${t.tutorial_number}`}
                </span>
                <span
                  style={{ fontSize: 12, fontWeight: 700, color: "#1D9E75" }}
                >
                  {t.score}%
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
