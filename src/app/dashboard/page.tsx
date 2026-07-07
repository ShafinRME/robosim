import { redirect } from "next/navigation";
import { getDashboardData } from "@/app/actions/dashboard";
import ProfileCard from "@/components/dashboard/ProfileCard";
import SessionWidget from "@/components/dashboard/SessionWidget";
import TutorialProgressCard from "@/components/dashboard/TutorialProgressCard";
import SessionHistoryCard from "@/components/dashboard/SessionHistoryCard";
import UpgradeCTA from "@/components/dashboard/UpgradeCTA";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string; cooldown?: string }>;
}) {
  const params = await searchParams;
  const data = await getDashboardData();

  // Defense in depth: middleware already guarantees an authenticated user
  // reaches this route, but we never trust that alone — verify the profile
  // actually resolved before rendering anything that assumes it exists.
  if (!data.profile) {
    redirect("/auth/login");
  }

  // Premium/admin users get their own dashboard — this page is free-tier only.
  if (data.profile.role === "premium") {
    redirect("/dashboard/premium");
  }
  if (data.profile.role === "admin") {
    redirect("/dashboard/admin");
  }

  return (
    <div>
      <h1
        style={{
          fontSize: 24,
          fontWeight: 800,
          color: "#fff",
          marginBottom: 24,
        }}
      >
        Dashboard
      </h1>

      {params.expired === "true" && (
        <div
          style={{
            background: "rgba(239,68,68,0.08)",
            border: "1px solid rgba(239,68,68,0.25)",
            borderRadius: 12,
            padding: "16px 20px",
            marginBottom: 24,
            display: "flex",
            alignItems: "flex-start",
            gap: 12,
          }}
        >
          <span style={{ fontSize: 20, flexShrink: 0 }}>⏰</span>
          <div>
            <div
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: "#EF4444",
                marginBottom: 4,
              }}
            >
              Your Premium membership has expired
            </div>
            <div
              style={{
                fontSize: 13,
                color: "rgba(255,255,255,0.5)",
                lineHeight: 1.6,
              }}
            >
              You`&apos;`ve been moved back to the free tier. Renew anytime to
              restore unlimited access, all tutorials, and data export.
            </div>
            <a
              href="/payment"
              style={{
                display: "inline-block",
                marginTop: 10,
                padding: "8px 18px",
                borderRadius: 8,
                background: "linear-gradient(135deg, #7F77DD, #378ADD)",
                color: "#fff",
                fontSize: 12,
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              Renew Premium →
            </a>
          </div>
        </div>
      )}

      {params.cooldown && (
        <div
          style={{
            background: "rgba(251,191,36,0.08)",
            border: "1px solid rgba(251,191,36,0.25)",
            borderRadius: 12,
            padding: "16px 20px",
            marginBottom: 24,
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <span style={{ fontSize: 20 }}>⏱</span>
          <div>
            <div
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: "#FBBF24",
                marginBottom: 4,
              }}
            >
              Session cooldown active
            </div>
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.5)" }}>
              Your 45-minute session has ended. You can start a new session
              after the cooldown period shown in the Session widget below.
            </div>
          </div>
        </div>
      )}

      <div style={{ marginBottom: 20 }}>
        <ProfileCard profile={data.profile} />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 20,
        }}
      >
        <SessionWidget
          role={data.profile.role}
          sessionLimits={data.sessionLimits}
        />
        <TutorialProgressCard tutorialProgress={data.tutorialProgress} />
        <SessionHistoryCard recentSessions={data.recentSessions} />
        {data.profile.role === "normal" && <UpgradeCTA />}
      </div>
    </div>
  );
}
