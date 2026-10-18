import Link from "next/link";
import { createClient } from "@/lib/db/server";
import { redirect } from "next/navigation";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();

  if (!user) redirect("/auth/login");

  const { data: profile } = await db
    .from("profiles")
    .select("first_name, role")
    .eq("id", user.id)
    .single();

  return (
    <div style={{ minHeight: "100vh", background: "#0a0a0a" }}>
      {/* Top bar */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          height: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 32px",
          background: "rgba(10,10,10,0.85)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(127,119,221,0.15)",
        }}
      >
        <Link
          href="/landing"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            textDecoration: "none",
          }}
        >
          <img
            src="/logo.png"
            alt="RoboSim"
            style={{ width: 30, height: 30, borderRadius: 8 }}
          />
          <span style={{ fontSize: 16, fontWeight: 700 }}>
            <span style={{ color: "#fff" }}>Robo</span>
            <span style={{ color: "#378ADD" }}>Sim</span>
          </span>
        </Link>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontSize: 13, color: "rgba(255,255,255,0.5)" }}>
            {profile?.role === "admin" && "🛡 "}
            {profile?.role === "premium" && "⭐ "}
            {profile?.first_name ?? "there"}
          </span>
        </div>
      </div>

      <main style={{ padding: "32px", maxWidth: 1100, margin: "0 auto" }}>
        {children}
      </main>
    </div>
  );
}
