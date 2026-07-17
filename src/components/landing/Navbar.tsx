import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "./LogoutButton";
import MobileMenu from "./MobileMenu";
import SimulatorButton from "./SimulatorButton";
import NavLinks from "./NavLinks";

export default async function Navbar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let firstName: string | null = null;
  let role: string = "normal";
  let cooldownUntil: string | null = null;

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("first_name, role")
      .eq("id", user.id)
      .single();
    firstName = profile?.first_name ?? null;
    role = profile?.role ?? "normal";

    if (role === "normal") {
      const { data: limits } = await supabase
        .from("session_limits")
        .select("cooldown_until")
        .eq("user_id", user.id)
        .single();

      if (limits?.cooldown_until) {
        const cooldownEnd = new Date(limits.cooldown_until);
        if (cooldownEnd > new Date()) {
          cooldownUntil = limits.cooldown_until;
        }
      }
    }
  }

  return (
    <nav
      className="nav-root"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        height: 66,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 40px",
        background: "rgba(8,8,14,0.78)",
        backdropFilter: "blur(22px)",
        borderBottom: "1px solid transparent",
        backgroundImage:
          "linear-gradient(rgba(8,8,14,0.78), rgba(8,8,14,0.78)), linear-gradient(90deg, rgba(127,119,221,0.35), rgba(55,138,221,0.25), rgba(216,168,45,0.2))",
        backgroundOrigin: "border-box",
        backgroundClip: "padding-box, border-box",
      }}
    >
      {/* Logo */}
      <Link
        href="/"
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
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            filter: "drop-shadow(0 0 8px rgba(55,138,221,0.35))",
          }}
        />
        <span
          style={{
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: -0.5,
          }}
        >
          <span style={{ color: "#fff" }}>Robo</span>
          <span style={{ color: "#378ADD" }}>Sim</span>
        </span>
      </Link>

      {/* Center nav links — active-state aware */}
      <NavLinks tutorialsHref={user ? "/tutorials" : "/landing#tutorials"} />

      {/* Right side — auth state */}
      <div
        className="nav-right"
        style={{ display: "flex", alignItems: "center", gap: 12 }}
      >
        {user ? (
          <>
            <SimulatorButton isLoggedIn={true} cooldownUntil={cooldownUntil} />

            {role === "admin" && (
              <span
                className="nav-role-badge"
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: "#D85A30",
                  background: "rgba(216,90,48,0.12)",
                  border: "1px solid rgba(216,90,48,0.3)",
                  borderRadius: 999,
                  padding: "3px 10px",
                  letterSpacing: 1,
                  textTransform: "uppercase",
                }}
              >
                ● Admin
              </span>
            )}
            {role === "premium" && (
              <span
                className="nav-role-badge"
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: "#FBBF24",
                  background: "rgba(251,191,36,0.12)",
                  border: "1px solid rgba(251,191,36,0.3)",
                  borderRadius: 999,
                  padding: "3px 10px",
                  letterSpacing: 1,
                  textTransform: "uppercase",
                }}
              >
                ★ Premium
              </span>
            )}

            <span
              className="nav-greeting"
              style={{
                fontSize: 13,
                color: "rgba(255,255,255,0.6)",
              }}
            >
              Hi, {firstName ?? "there"}
            </span>

            <Link
              href={
                role === "admin"
                  ? "/dashboard/admin"
                  : role === "premium"
                    ? "/dashboard/premium"
                    : "/dashboard"
              }
              className="nav-dashboard-link"
              style={{
                padding: "8px 18px",
                borderRadius: 9,
                border: "1px solid rgba(127,119,221,0.4)",
                background: "rgba(127,119,221,0.1)",
                color: "#9C94F0",
                fontSize: 13,
                fontWeight: 600,
                textDecoration: "none",
                transition: "all 0.2s ease",
              }}
            >
              Dashboard
            </Link>

            <LogoutButton />
          </>
        ) : (
          <>
            <Link
              href="/auth/login"
              style={{
                fontSize: 13,
                color: "rgba(255,255,255,0.62)",
                textDecoration: "none",
                fontWeight: 500,
                padding: "8px 12px",
              }}
            >
              Log In
            </Link>
            <SimulatorButton isLoggedIn={false} cooldownUntil={null} />
          </>
        )}
      </div>
      <MobileMenu
        isLoggedIn={!!user}
        firstName={firstName}
        role={role as "normal" | "premium" | "admin"}
        tutorialsHref={user ? "/tutorials" : "/landing#tutorials"}
        dashboardHref={
          role === "admin"
            ? "/dashboard/admin"
            : role === "premium"
              ? "/dashboard/premium"
              : "/dashboard"
        }
      />

      <style>{`
        .nav-dashboard-link:hover {
          background: rgba(127,119,221,0.18) !important;
          border-color: rgba(127,119,221,0.6) !important;
        }
        @media (max-width: 768px) {
          .nav-center { display: none !important; }
          .nav-right { display: none !important; }
          .nav-root { padding: 0 16px !important; }
        }
      `}</style>
    </nav>
  );
}
