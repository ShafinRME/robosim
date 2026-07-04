import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/admin-guard";
import { getAdminOverview } from "@/app/actions/admin";
import OverviewCards from "@/components/admin/OverviewCards";
import UserManagementTable from "@/components/admin/UserManagementTable";
import ActiveSessionsPanel from "@/components/admin/ActiveSessionsPanel";

export default async function AdminDashboardPage() {
  const { authorized } = await requireAdmin();

  if (!authorized) {
    redirect("/dashboard");
  }

  const { stats } = await getAdminOverview();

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

      <ActiveSessionsPanel />
    </div>
  );
}
