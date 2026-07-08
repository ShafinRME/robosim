import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "./LogoutButton";
import MobileMenu from "./MobileMenu";
import SimulatorButton from "./SimulatorButton";

export default async function Navbar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Fetch first name if logged in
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

    // Check cooldown for normal users only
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
    // premium/admin: no cooldown ever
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
        height: 64,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 40px",
        background: "rgba(10,10,10,0.82)",
        backdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(127,119,221,0.15)",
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
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: "linear-gradient(135deg, #7F77DD, #378ADD)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 16,
          }}
        >
          🦾
        </div>
        <span
          style={{
            fontSize: 18,
            fontWeight: 700,
            color: "#fff",
            letterSpacing: -0.5,
          }}
        >
          RoboSim
        </span>
      </Link>

      {/* Center nav links */}
      <div
        className="nav-center"
        style={{ display: "flex", alignItems: "center", gap: 32 }}
      >
        {[
          // Point directly at /landing#... rather than /#... — the root
          // route ("/") server-redirects to /landing, and that redirect()
          // call drops the hash fragment, so /#features would land on
          // /landing with no scroll target at all.
          { label: "Features", href: "/landing#features" },
          { label: "Benchmark", href: "/landing#benchmark" },
          {
            label: "Tutorials",
            href: user ? "/tutorials" : "/landing#tutorials",
          },
          { label: "Pricing", href: "/landing#pricing" },
          { label: "Research", href: "/landing#research" },
        ].map((link) => (
          <Link
            key={link.label}
            href={link.href}
            style={{
              fontSize: 14,
              color: "rgba(255,255,255,0.6)",
              textDecoration: "none",
              fontWeight: 500,
              transition: "color 0.2s ease",
            }}
          >
            {link.label}
          </Link>
        ))}
      </div>

      {/* Right side — auth state */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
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
                  borderRadius: 6,
                  padding: "2px 8px",
                  letterSpacing: 1,
                  textTransform: "uppercase",
                }}
              >
                Admin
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
                  borderRadius: 6,
                  padding: "2px 8px",
                  letterSpacing: 1,
                  textTransform: "uppercase",
                }}
              >
                Premium
              </span>
            )}

            {/* Greeting */}
            <span
              className="nav-greeting"
              style={{
                fontSize: 13,
                color: "rgba(255,255,255,0.6)",
              }}
            >
              Hi, {firstName ?? "there"}
            </span>

            {/* Dashboard link — routes premium/admin to their dashboard */}
            <Link
              href={
                role === "admin"
                  ? "/dashboard/admin"
                  : role === "premium"
                    ? "/dashboard/premium"
                    : "/dashboard"
              }
              style={{
                padding: "8px 18px",
                borderRadius: 8,
                border: "1px solid rgba(127,119,221,0.35)",
                background: "rgba(127,119,221,0.08)",
                color: "#7F77DD",
                fontSize: 13,
                fontWeight: 600,
                textDecoration: "none",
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
                color: "rgba(255,255,255,0.6)",
                textDecoration: "none",
                fontWeight: 500,
              }}
            >
              Log In
            </Link>
            <SimulatorButton isLoggedIn={false} cooldownUntil={null} />
          </>
        )}
      </div>
      <MobileMenu />

      <style>{`
        @media (max-width: 768px) {
          .nav-center { display: none !important; }
          .nav-greeting { display: none !important; }
          .nav-role-badge { display: none !important; }
          .nav-root { padding: 0 16px !important; }
        }
      `}</style>
    </nav>
  );
}
