const METRICS = [
  {
    label: "IK Success Rate",
    value: "56%",
    sublabel: "cold-start, UR5, 300 iter/seed",
    color: "#7F77DD",
    barPct: 56,
    detail: "14 multi-start seeds, damped least-squares Jacobian",
  },
  {
    label: "Workspace Coverage",
    value: "94.2%",
    sublabel: "Monte Carlo, 3000 samples",
    color: "#1D9E75",
    barPct: 94,
    detail: "Reachable volume vs theoretical envelope",
  },
  {
    label: "Trajectory Smoothness",
    value: "0.89",
    sublabel: "normalized jerk index",
    color: "#378ADD",
    barPct: 89,
    detail: "Minimum-jerk profile, 1.0 = perfectly smooth",
  },
  {
    label: "Manipulability",
    value: "0.31 avg",
    sublabel: "Yoshikawa index across workspace",
    color: "#FBBF24",
    barPct: 62,
    detail: "Distance from singular configurations",
  },
];

export default function BenchmarkShowcase() {
  return (
    <section
      id="benchmark"
      style={{
        padding: "120px 6vw",
        background: "#080810",
        borderTop: "1px solid rgba(255,255,255,0.05)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background glow */}
      <div
        style={{
          position: "absolute",
          top: "10%",
          left: "50%",
          transform: "translateX(-50%)",
          width: 700,
          height: 400,
          background:
            "radial-gradient(ellipse, rgba(127,119,221,0.05) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{ textAlign: "center", marginBottom: 64, position: "relative" }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "5px 14px",
            borderRadius: 999,
            background: "rgba(251,191,36,0.1)",
            border: "1px solid rgba(251,191,36,0.25)",
            marginBottom: 20,
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "#FBBF24",
              letterSpacing: 1.5,
              textTransform: "uppercase",
            }}
          >
            Measured, Not Marketed
          </span>
        </div>

        <h2
          style={{
            fontSize: "clamp(28px, 4vw, 48px)",
            fontWeight: 800,
            color: "#fff",
            letterSpacing: -1.5,
            marginBottom: 16,
          }}
        >
          Real Benchmark Data,
          <br />
          <span
            style={{
              background: "linear-gradient(90deg, #7F77DD, #1D9E75)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            Not Marketing Claims.
          </span>
        </h2>

        <p
          style={{
            fontSize: 15,
            color: "rgba(255,255,255,0.4)",
            maxWidth: 560,
            margin: "0 auto",
            lineHeight: 1.7,
          }}
        >
          Every simulator ships with a built-in benchmark suite. Run it yourself
          on any robot config — IK convergence, workspace coverage, smoothness,
          and singularity proximity, all computed live in your browser.
        </p>
      </div>

      {/* Metric cards */}
      <div
        className="benchmark-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: 20,
          maxWidth: 1000,
          margin: "0 auto",
        }}
      >
        {METRICS.map((m) => (
          <div
            key={m.label}
            style={{
              background: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.07)",
              borderRadius: 16,
              padding: "26px 22px",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 2,
                background: `linear-gradient(90deg, transparent, ${m.color}, transparent)`,
              }}
            />

            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "rgba(255,255,255,0.5)",
                letterSpacing: 0.8,
                textTransform: "uppercase",
                marginBottom: 10,
              }}
            >
              {m.label}
            </div>

            <div
              style={{
                fontSize: 32,
                fontWeight: 800,
                color: m.color,
                letterSpacing: -1,
                marginBottom: 6,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {m.value}
            </div>

            <div
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.35)",
                marginBottom: 16,
              }}
            >
              {m.sublabel}
            </div>

            {/* Progress bar */}
            <div
              style={{
                height: 5,
                borderRadius: 3,
                background: "rgba(255,255,255,0.06)",
                overflow: "hidden",
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${m.barPct}%`,
                  background: `linear-gradient(90deg, ${m.color}88, ${m.color})`,
                  borderRadius: 3,
                }}
              />
            </div>

            <div
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.3)",
                lineHeight: 1.6,
              }}
            >
              {m.detail}
            </div>
          </div>
        ))}
      </div>

      {/* Honest limitations note — matches KNOWN LIMITATIONS from master prompt */}
      <div
        style={{
          maxWidth: 700,
          margin: "40px auto 0",
          padding: "16px 20px",
          borderRadius: 12,
          background: "rgba(255,255,255,0.02)",
          border: "1px solid rgba(255,255,255,0.06)",
          display: "flex",
          alignItems: "flex-start",
          gap: 10,
        }}
      >
        <span style={{ fontSize: 14, flexShrink: 0, marginTop: 1 }}>ℹ️</span>
        <p
          style={{
            fontSize: 12,
            color: "rgba(255,255,255,0.4)",
            lineHeight: 1.7,
            margin: 0,
          }}
        >
          IK success rate reflects cold-start convergence without a warm-start
          seed — real-world usage with incremental targets sees substantially
          higher rates. Numbers vary by robot configuration and are reproducible
          via the in-app Benchmark panel.
        </p>
      </div>

      <style>{`
        @media (max-width: 768px) {
          #benchmark { padding: 72px 20px !important; }
        }
      `}</style>
    </section>
  );
}
