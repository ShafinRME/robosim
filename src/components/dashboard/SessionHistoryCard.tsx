interface SessionHistoryCardProps {
  recentSessions: {
    id: string;
    started_at: string;
    ended_at: string | null;
    duration_minutes: number | null;
    robot_used: string | null;
  }[];
}

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const ROBOT_LABELS: Record<string, string> = {
  ur5: "UR5",
  scara: "SCARA",
  planar3dof: "3-DOF",
};

export default function SessionHistoryCard({
  recentSessions,
}: SessionHistoryCardProps) {
  return (
    <div
      style={{
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.07)",
        borderRadius: 16,
        padding: "24px",
      }}
    >
      <h3
        style={{
          fontSize: 15,
          fontWeight: 700,
          color: "#fff",
          margin: "0 0 16px",
        }}
      >
        🕐 Recent Sessions
      </h3>

      {recentSessions.length === 0 ? (
        <p style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
          No simulation sessions yet. Start one to see your history here.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {recentSessions.map((session) => (
            <div
              key={session.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.015)",
                border: "1px solid rgba(255,255,255,0.04)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: session.ended_at
                      ? "rgba(255,255,255,0.2)"
                      : "#1D9E75",
                    boxShadow: session.ended_at ? "none" : "0 0 6px #1D9E75",
                    flexShrink: 0,
                  }}
                />
                <div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: "rgba(255,255,255,0.75)",
                    }}
                  >
                    {session.robot_used
                      ? (ROBOT_LABELS[session.robot_used] ?? session.robot_used)
                      : "Unknown Robot"}
                  </div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
                    {formatRelativeDate(session.started_at)}
                  </div>
                </div>
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "rgba(255,255,255,0.4)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {session.duration_minutes !== null
                  ? `${session.duration_minutes} min`
                  : "In progress"}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
