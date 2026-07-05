import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/admin-guard";
import { getAdminOverview, getAdminAnalytics } from "@/app/actions/admin";
import OverviewCards from "@/components/admin/OverviewCards";
import UserManagementTable from "@/components/admin/UserManagementTable";
import ActiveSessionsPanel from "@/components/admin/ActiveSessionsPanel";
import SessionsTrendChart from "@/components/admin/SessionsTrendChart";
import RoleDistributionChart from "@/components/admin/RoleDistributionChart";
import TutorialCompletionChart from "@/components/admin/TutorialCompletionChart";
import ReviewModerationPanel from "@/components/admin/ReviewModerationPanel";
import FeedbackInboxPanel from "@/components/admin/FeedbackInboxPanel";
import AnnouncementComposer from "@/components/admin/AnnouncementComposer";
import PaymentManagementPanel from "@/components/admin/PaymentManagementPanel";

export default async function AdminDashboardPage() {
  const { authorized } = await requireAdmin();

  if (!authorized) {
    redirect("/dashboard");
  }

  const { stats } = await getAdminOverview();
  const { data: analytics } = await getAdminAnalytics();

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginBottom: 24,
        }}
      >
        <h1 style={{ fontSize: 24, fontWeight: 800, color: "#fff", margin: 0 }}>
          Admin Dashboard
        </h1>
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#D85A30",
            background: "rgba(216,90,48,0.12)",
            border: "1px solid rgba(216,90,48,0.3)",
            borderRadius: 6,
            padding: "3px 9px",
            letterSpacing: 0.5,
          }}
        >
          🛡 ADMIN
        </span>
      </div>

      {stats && (
        <div style={{ marginBottom: 32 }}>
          <OverviewCards stats={stats} />
        </div>
      )}

      <div style={{ marginBottom: 32 }}>
        <UserManagementTable />
      </div>

      <div style={{ marginBottom: 32 }}>
        <ActiveSessionsPanel />
      </div>

      <div style={{ marginBottom: 32 }}>
        <PaymentManagementPanel />
      </div>

      <div style={{ marginBottom: 32 }}>
        <ReviewModerationPanel />
      </div>

      <div style={{ marginBottom: 32 }}>
        <FeedbackInboxPanel />
      </div>

      <div style={{ marginBottom: 32 }}>
        <AnnouncementComposer />
      </div>

      {analytics && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <SessionsTrendChart data={analytics.sessionsPerDay} />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: 20,
            }}
          >
            <RoleDistributionChart data={analytics.roleDistribution} />
            <TutorialCompletionChart data={analytics.tutorialCompletionRates} />
          </div>
          <div
            style={{
              background: "rgba(127,119,221,0.05)",
              border: "1px solid rgba(127,119,221,0.2)",
              borderRadius: 16,
              padding: "20px 24px",
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              width: "fit-content",
            }}
          >
            <span style={{ fontSize: 20 }}>⏱</span>
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: "rgba(255,255,255,0.4)",
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                }}
              >
                Avg. Session Duration
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#7F77DD" }}>
                {analytics.avgSessionDuration} minutes
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
