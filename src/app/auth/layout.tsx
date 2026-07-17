import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "#0a0a0a",
        padding: 20,
      }}
    >
      {/* Logo — back to landing */}
      <Link
        href="/landing"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          textDecoration: "none",
          marginBottom: 28,
        }}
      >
        <img
          src="/logo.png"
          alt="RoboSim"
          style={{ width: 36, height: 36, borderRadius: 10 }}
        />
        <span
          style={{
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: -0.5,
          }}
        >
          <span style={{ color: "#fff" }}>Robo</span>
          <span style={{ color: "#378ADD" }}>Sim</span>
        </span>
      </Link>

      <div
        style={{
          width: "100%",
          maxWidth: 540,
          background: "rgba(10,10,10,0.82)",
          backdropFilter: "blur(20px)",
          border: "1px solid rgba(127,119,221,0.25)",
          borderRadius: 16,
          padding: "40px 36px",
        }}
      >
        {children}
      </div>
    </div>
  );
}
