import { redirect } from "next/navigation";
import Link from "next/link";
import { getDashboardData } from "@/app/actions/dashboard";
import { getPremiumStats } from "@/app/actions/premium";
import { checkMembershipExpiry } from "@/app/actions/membership";
import ProfileCard from "@/components/dashboard/ProfileCard";
import PremiumUsageCard from "@/components/dashboard/PremiumUsageCard";
import ResearchExportCard from "@/components/dashboard/ResearchExportCard";
import BenchmarkHistoryCard from "@/components/dashboard/BenchmarkHistoryCard";
import TutorialAchievementsCard from "@/components/dashboard/TutorialAchievementsCard";
import PaymentHistoryCard from "@/components/dashboard/PaymentHistoryCard";

export default async function PremiumDashboardPage() {
  const data = await getDashboardData();

  // Defense in depth — same pattern as normal dashboard (Day 46).
  // Middleware already blocks non-premium JWTs from reaching this route,
  // but we independently re-verify against the DB (source of truth,
  // not the potentially-stale JWT) before rendering anything premium-only.
  if (!data.profile) {
    redirect("/auth/login");
  }
  if (data.profile.role !== "premium" && data.profile.role !== "admin") {
    redirect("/dashboard");
  }

  // Check membership expiry — downgrade if expired
  const expiryCheck = await checkMembershipExpiry();
  if (expiryCheck.wasDowngraded) {
    redirect("/dashboard?expired=true");
  }

  const premiumStats = await getPremiumStats();

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <h1
            style={{ fontSize: 24, fontWeight: 800, color: "#fff", margin: 0 }}
          >
            Premium Dashboard
          </h1>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: "#FBBF24",
              background: "rgba(251,191,36,0.12)",
              border: "1px solid rgba(251,191,36,0.3)",
              borderRadius: 6,
              padding: "3px 9px",
              letterSpacing: 0.5,
            }}
          >
            ⭐ PREMIUM
          </span>
        </div>

        <Link
          href="/simulation"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "11px 24px",
            borderRadius: 10,
            background: "linear-gradient(135deg, #7F77DD, #378ADD)",
            color: "#fff",
            fontSize: 14,
            fontWeight: 700,
            textDecoration: "none",
            boxShadow: "0 0 24px rgba(127,119,221,0.3)",
          }}
        >
          🚀 Launch Simulator
        </Link>
      </div>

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
        <PremiumUsageCard
          totalSessions={premiumStats.totalSessions}
          totalMinutes={premiumStats.totalMinutes}
        />
        <TutorialAchievementsCard tutorialProgress={data.tutorialProgress} />
        <ResearchExportCard />
        <BenchmarkHistoryCard benchmarkCount={premiumStats.benchmarkCount} />
        <PaymentHistoryCard />
      </div>
    </div>
  );
}
