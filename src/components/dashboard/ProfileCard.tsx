interface ProfileCardProps {
  profile: {
    first_name: string;
    last_name: string;
    email: string;
    role: "normal" | "premium" | "admin";
    university: string | null;
    department: string | null;
    created_at: string;
  };
}

const ROLE_BADGES = {
  normal: { label: "Free Plan", color: "#7F77DD", icon: "👤" },
  premium: { label: "Premium", color: "#FBBF24", icon: "⭐" },
  admin: { label: "Admin", color: "#D85A30", icon: "🛡" },
};

export default function ProfileCard({ profile }: ProfileCardProps) {
  const badge = ROLE_BADGES[profile.role];
  const memberSince = new Date(profile.created_at).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div
      style={{
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.07)",
        borderRadius: 16,
        padding: "28px",
        display: "flex",
        alignItems: "center",
        gap: 20,
        flexWrap: "wrap",
      }}
    >
      {/* Avatar */}
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: "50%",
          background: `${badge.color}20`,
          border: `2px solid ${badge.color}50`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 24,
          fontWeight: 800,
          color: badge.color,
          flexShrink: 0,
        }}
      >
        {profile.first_name.charAt(0).toUpperCase()}
        {profile.last_name.charAt(0).toUpperCase()}
      </div>

      {/* Info */}
      <div style={{ flex: 1, minWidth: 200 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 4,
          }}
        >
          <h2
            style={{ fontSize: 19, fontWeight: 700, color: "#fff", margin: 0 }}
          >
            {profile.first_name} {profile.last_name}
          </h2>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: badge.color,
              background: `${badge.color}15`,
              border: `1px solid ${badge.color}35`,
              borderRadius: 6,
              padding: "2px 8px",
              letterSpacing: 0.5,
            }}
          >
            {badge.icon} {badge.label}
          </span>
        </div>
        <div
          style={{
            fontSize: 13,
            color: "rgba(255,255,255,0.4)",
            marginBottom: 8,
          }}
        >
          {profile.email}
        </div>
        {(profile.university || profile.department) && (
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.35)" }}>
            {profile.university}
            {profile.university && profile.department && " · "}
            {profile.department}
          </div>
        )}
      </div>

      {/* Member since */}
      <div style={{ textAlign: "right", flexShrink: 0 }}>
        <div
          style={{
            fontSize: 10,
            color: "rgba(255,255,255,0.3)",
            letterSpacing: 0.5,
            textTransform: "uppercase",
            marginBottom: 2,
          }}
        >
          Member Since
        </div>
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: "rgba(255,255,255,0.6)",
          }}
        >
          {memberSince}
        </div>
      </div>
    </div>
  );
}
