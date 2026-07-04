import { redirect } from "next/navigation";
import { getDashboardData } from "@/app/actions/dashboard";
import ProfileCard from "@/components/dashboard/ProfileCard";
import SessionWidget from "@/components/dashboard/SessionWidget";
import TutorialProgressCard from "@/components/dashboard/TutorialProgressCard";
import SessionHistoryCard from "@/components/dashboard/SessionHistoryCard";
import UpgradeCTA from "@/components/dashboard/UpgradeCTA";

export default async function DashboardPage() {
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
