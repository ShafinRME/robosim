import Link from "next/link";

const FOOTER_LINKS = {
  Product: [
    { label: "Simulator", href: "/" },
    { label: "Tutorials", href: "/#tutorials" },
    { label: "Pricing", href: "/#pricing" },
    { label: "Changelog", href: "#" },
  ],
  Research: [
    { label: "Benchmark Suite", href: "/" },
    { label: "Python Bridge", href: "/" },
    { label: "ROS2 Bridge", href: "/" },
    { label: "IEEE Paper", href: "#" },
  ],
  Developer: [
    { label: "GitHub", href: "https://github.com/ShafinRME/robosim" },
    { label: "API Docs", href: "#" },
    { label: "URDF Import", href: "/" },
    { label: "Data Export", href: "/" },
  ],
  Support: [
    { label: "Contact", href: "/#feedback" },
    { label: "Bug Report", href: "/#feedback" },
    { label: "Feature Request", href: "/#feedback" },
    { label: "FAQ", href: "#" },
  ],
};

const TECH_STACK = [
  { label: "Next.js 16", color: "#fff" },
  { label: "Three.js", color: "#7F77DD" },
  { label: "Supabase", color: "#1D9E75" },
  { label: "TypeScript", color: "#378ADD" },
  { label: "Tailwind", color: "#D85A30" },
];

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      className="footer-root"
      style={{
        background: "#080810",
        borderTop: "1px solid rgba(127,119,221,0.12)",
        padding: "64px 6vw 32px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background glow */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: "30%",
          width: 400,
          height: 1,
          background:
            "linear-gradient(90deg, transparent, rgba(127,119,221,0.6), transparent)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -120,
          left: "50%",
          transform: "translateX(-50%)",
          width: 600,
          height: 300,
          background:
            "radial-gradient(ellipse, rgba(127,119,221,0.04) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      {/* Top section */}
      <div className="footer-grid">
        {/* Brand column */}
        <div className="footer-brand">
          {/* Logo */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 16,
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "linear-gradient(135deg, #7F77DD, #378ADD)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 18,
              }}
            >
              🦾
            </div>
            <span
              style={{
                fontSize: 20,
                fontWeight: 800,
                color: "#fff",
                letterSpacing: -0.5,
              }}
            >
              RoboSim
            </span>
          </div>

          <p
            style={{
              fontSize: 13,
              color: "rgba(255,255,255,0.4)",
              lineHeight: 1.75,
              maxWidth: 260,
              marginBottom: 24,
            }}
          >
            A browser-based 6-DOF robot arm simulator for researchers, students,
            and educators. No installation required.
          </p>

          {/* Tech stack badges */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 6,
              marginBottom: 24,
            }}
          >
            {TECH_STACK.map((tech) => (
              <span
                key={tech.label}
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  color: tech.color,
                  background: `${tech.color}12`,
                  border: `1px solid ${tech.color}28`,
                  borderRadius: 6,
                  padding: "3px 8px",
                  letterSpacing: 0.3,
                }}
              >
                {tech.label}
              </span>
            ))}
          </div>

          {/* GitHub CTA */}
          <a
            href="https://github.com/ShafinRME/robosim"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 14px",
              borderRadius: 10,
              background: "rgba(127,119,221,0.06)",
              border: "1px solid rgba(127,119,221,0.2)",
              textDecoration: "none",
            }}
          >
            <span style={{ fontSize: 14 }}>⭐</span>
            <div>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: "#7F77DD",
                  letterSpacing: 0.5,
                  textTransform: "uppercase",
                }}
              >
                Open Source
              </div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)" }}>
                Star us on GitHub
              </div>
            </div>
          </a>
        </div>

        {/* Link columns */}
        {Object.entries(FOOTER_LINKS).map(([title, links]) => (
          <div key={title}>
            <h4 className="footer-h4">{title}</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {links.map((link) => (
                <Link key={link.label} href={link.href} className="footer-link">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Divider */}
      <div
        style={{
          height: 1,
          background:
            "linear-gradient(90deg, transparent, rgba(127,119,221,0.2), rgba(29,158,117,0.2), transparent)",
          marginBottom: 28,
        }}
      />

      {/* Bottom bar */}
      <div className="footer-bottom">
        <div
          style={{
            fontSize: 12,
            color: "rgba(255,255,255,0.25)",
          }}
        >
          © {year} RoboSim · Built by{" "}
          <span style={{ color: "rgba(127,119,221,0.7)", fontWeight: 600 }}>
            Md. Shafin Ahmed
          </span>{" "}
          · University of Dhaka, Robotics &amp; Mechatronics Engineering
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Link
            href="https://github.com/ShafinRME/robosim"
            className="footer-bottom-link"
          >
            <span>⭐</span> Star on GitHub
          </Link>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12,
              color: "rgba(255,255,255,0.25)",
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "#1D9E75",
                boxShadow: "0 0 6px #1D9E75",
                display: "inline-block",
              }}
            />
            All systems operational
          </div>
        </div>
      </div>
      <style>{`
        .footer-root { padding: 64px 6vw 32px; }
        .footer-grid { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr 1fr; gap: 48px; margin-bottom: 56px; }
        .footer-bottom { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
        .footer-link {
          font-size: 13px;
          color: rgba(255,255,255,0.4);
          text-decoration: none;
          transition: color 0.2s ease, transform 0.2s ease;
          display: inline-block;
        }
        .footer-link:hover {
          color: rgba(255,255,255,0.85) !important;
          transform: translateX(3px);
        }
        .footer-bottom-link {
          font-size: 12px;
          color: rgba(255,255,255,0.3);
          text-decoration: none;
          display: flex;
          align-items: center;
          gap: 6px;
          transition: color 0.2s ease;
        }
        .footer-bottom-link:hover { color: rgba(255,255,255,0.7) !important; }
        .footer-h4 {
          font-size: 11px;
          font-weight: 700;
          color: rgba(255,255,255,0.5);
          letter-spacing: 1.5px;
          text-transform: uppercase;
          margin: 0 0 16px 0;
        }
        @media (max-width: 768px) {
          .footer-root { padding: 48px 20px 28px; }
          .footer-grid { grid-template-columns: 1fr 1fr !important; gap: 28px !important; }
          .footer-brand { grid-column: 1 / -1; }
          .footer-bottom { flex-direction: column; align-items: flex-start; gap: 12px; }
        }
        @media (max-width: 480px) {
          .footer-grid { grid-template-columns: 1fr 1fr !important; gap: 20px !important; }
        }
      `}</style>
    </footer>
  );
}
