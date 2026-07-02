import Link from "next/link";

const FEATURES = [
  {
    icon: "🎯",
    title: "Inverse Kinematics",
    description:
      "Hybrid analytical-numerical Jacobian solver with 14 multi-start seeds, stall detection, and damped least squares. IK ghost arms show multiple solutions simultaneously.",
    color: "#7F77DD",
    tag: "Core Engine",
  },
  {
    icon: "⚡",
    title: "Real-Time Dynamics",
    description:
      "Live joint velocity, acceleration, and gravity torque computation with canvas-based scrolling graph. Export dynamics data as CSV for offline analysis.",
    color: "#378ADD",
    tag: "Analysis",
  },
  {
    icon: "🦾",
    title: "Multi-Robot Mode",
    description:
      "Run up to 5 robot instances simultaneously. Ghost arm rendering freezes inactive robots at 500ms accuracy while the active arm runs at full RAF speed.",
    color: "#1D9E75",
    tag: "Advanced",
  },
  {
    icon: "📡",
    title: "ROS2 Bridge",
    description:
      "Auto-generate sensor_msgs/JointState publisher nodes and launch files. Copy-paste ready Python ROS2 code that mirrors your current robot configuration.",
    color: "#D85A30",
    tag: "Research",
  },
  {
    icon: "🔬",
    title: "Sensor Simulation",
    description:
      "Proximity sensors with configurable range, force-torque sensors, and quadrature encoders with bit-depth and noise modeling. Real-time readings panel.",
    color: "#7F77DD",
    tag: "Research",
  },
  {
    icon: "🏁",
    title: "Benchmark Suite",
    description:
      "Automated IK success rate, workspace coverage (Monte Carlo), trajectory smoothness index, and manipulability distribution. Export benchmark reports as JSON.",
    color: "#FBBF24",
    tag: "Research",
  },
  {
    icon: "🤖",
    title: "URDF Import",
    description:
      "Browser-native DOMParser reads URDF files with no server upload. Rodrigues rotation FK handles arbitrary joint axes. Supports revolute and prismatic joints.",
    color: "#D4537E",
    tag: "Import",
  },
  {
    icon: "🐍",
    title: "Python Bridge",
    description:
      "Generate matplotlib figures and runnable Jupyter notebooks from your simulation session. One-click export of joint trajectories as pandas DataFrames.",
    color: "#1D9E75",
    tag: "Research",
  },
  {
    icon: "📦",
    title: "Pick & Place",
    description:
      "8-step state machine sequencer with approach, grasp, lift, transport, and release phases. Pause/resume mid-sequence with full IK re-targeting on resume.",
    color: "#FBBF24",
    tag: "Simulation",
  },
  {
    icon: "🔧",
    title: "DH Parameter Editor",
    description:
      "Live Denavit-Hartenberg parameter editing rebuilds the robot geometry in real time. Export custom configurations as JSON for reproducible experiments.",
    color: "#378ADD",
    tag: "Education",
  },
  {
    icon: "📐",
    title: "Theory Reference",
    description:
      "KaTeX-rendered mathematical theory panel covering DH matrices, Jacobians, singularity analysis, and trajectory planning — contextual to the open panel.",
    color: "#7F77DD",
    tag: "Education",
  },
  {
    icon: "🏆",
    title: "Assessment System",
    description:
      "Auto-generated IK challenges with randomized targets, manipulability thresholds, and trajectory constraints. Scores feed directly into the IEEE paper dataset.",
    color: "#D85A30",
    tag: "Education",
  },
];

const ROBOT_TYPES = [
  {
    name: "UR5",
    dof: "6-DOF",
    color: "#7F77DD",
    desc: "Industrial serial manipulator — full IK, pick & place, all features",
  },
  {
    name: "SCARA",
    dof: "4-DOF",
    color: "#D85A30",
    desc: "Selective compliance — fast planar assembly simulation",
  },
  {
    name: "3DOF",
    dof: "3-DOF",
    color: "#1D9E75",
    desc: "Planar arm — ideal for teaching basic kinematics concepts",
  },
  {
    name: "URDF",
    dof: "Custom",
    color: "#D4537E",
    desc: "Import any robot from a URDF file — browser-native parsing",
  },
];

export default function Features() {
  return (
    <section
      id="features"
      style={{
        background: "#0a0a0a",
        padding: "120px 6vw",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background decoration */}
      <div
        style={{
          position: "absolute",
          top: "20%",
          right: -200,
          width: 600,
          height: 600,
          borderRadius: "50%",
          background:
            "radial-gradient(ellipse, rgba(127,119,221,0.04) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: "10%",
          left: -200,
          width: 500,
          height: 500,
          borderRadius: "50%",
          background:
            "radial-gradient(ellipse, rgba(29,158,117,0.04) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      {/* Section header */}
      <div style={{ textAlign: "center", marginBottom: 80 }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "5px 14px",
            borderRadius: 999,
            background: "rgba(127,119,221,0.1)",
            border: "1px solid rgba(127,119,221,0.25)",
            marginBottom: 20,
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "#7F77DD",
              letterSpacing: 1.5,
              textTransform: "uppercase",
            }}
          >
            Everything You Need
          </span>
        </div>

        <h2
          style={{
            fontSize: "clamp(28px, 4vw, 52px)",
            fontWeight: 800,
            color: "#fff",
            letterSpacing: -1.5,
            lineHeight: 1.1,
            marginBottom: 16,
          }}
        >
          Research-Grade Tools,
          <br />
          <span
            style={{
              background: "linear-gradient(90deg, #7F77DD, #378ADD, #1D9E75)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            Zero Installation.
          </span>
        </h2>

        <p
          style={{
            fontSize: 16,
            color: "rgba(255,255,255,0.45)",
            maxWidth: 520,
            margin: "0 auto",
            lineHeight: 1.7,
          }}
        >
          20+ specialized panels covering every aspect of robot arm simulation —
          from IK solving to ROS2 integration.
        </p>
      </div>

      {/* Feature grid */}
      <div
        className="features-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          gap: 20,
          marginBottom: 100,
        }}
      >
        {FEATURES.map((f) => (
          <div
            key={f.title}
            style={{
              background: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.06)",
              borderRadius: 16,
              padding: "28px 28px",
              position: "relative",
              overflow: "hidden",
              transition: "border-color 0.2s ease, background 0.2s ease",
            }}
          >
            {/* Top accent line */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 24,
                right: 24,
                height: 1,
                background: `linear-gradient(90deg, transparent, ${f.color}55, transparent)`,
              }}
            />

            {/* Tag */}
            <div
              style={{
                position: "absolute",
                top: 20,
                right: 20,
                fontSize: 9,
                fontWeight: 700,
                color: f.color,
                background: `${f.color}15`,
                border: `1px solid ${f.color}30`,
                borderRadius: 5,
                padding: "2px 7px",
                letterSpacing: 0.8,
                textTransform: "uppercase",
              }}
            >
              {f.tag}
            </div>

            {/* Icon */}
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: `${f.color}15`,
                border: `1px solid ${f.color}30`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
                marginBottom: 16,
              }}
            >
              {f.icon}
            </div>

            {/* Title */}
            <h3
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: "#fff",
                marginBottom: 10,
                letterSpacing: -0.3,
              }}
            >
              {f.title}
            </h3>

            {/* Description */}
            <p
              style={{
                fontSize: 13,
                color: "rgba(255,255,255,0.45)",
                lineHeight: 1.7,
                margin: 0,
              }}
            >
              {f.description}
            </p>
          </div>
        ))}
      </div>

      {/* Robot types section */}
      <div
        style={{
          borderTop: "1px solid rgba(255,255,255,0.06)",
          paddingTop: 80,
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <h2
            style={{
              fontSize: "clamp(24px, 3vw, 40px)",
              fontWeight: 800,
              color: "#fff",
              letterSpacing: -1,
              marginBottom: 12,
            }}
          >
            Four Robot Types Built In
          </h2>
          <p
            style={{
              fontSize: 15,
              color: "rgba(255,255,255,0.4)",
            }}
          >
            Or import your own via URDF
          </p>
        </div>

        <div
          className="robot-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: 16,
            marginBottom: 64,
          }}
        >
          {ROBOT_TYPES.map((robot) => (
            <div
              key={robot.name}
              style={{
                background: `${robot.color}08`,
                border: `1px solid ${robot.color}25`,
                borderRadius: 14,
                padding: "24px 20px",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: robot.color,
                  letterSpacing: 1.5,
                  textTransform: "uppercase",
                  marginBottom: 6,
                }}
              >
                {robot.dof}
              </div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  color: "#fff",
                  marginBottom: 10,
                  letterSpacing: -0.5,
                }}
              >
                {robot.name}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "rgba(255,255,255,0.4)",
                  lineHeight: 1.6,
                }}
              >
                {robot.desc}
              </div>

              {/* Color dot */}
              <div
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: robot.color,
                  boxShadow: `0 0 8px ${robot.color}`,
                  margin: "14px auto 0",
                }}
              />
            </div>
          ))}
        </div>

        {/* CTA banner */}
        <div
          className="features-cta"
          style={{
            background:
              "linear-gradient(135deg, rgba(127,119,221,0.08), rgba(55,138,221,0.08))",
            border: "1px solid rgba(127,119,221,0.2)",
            borderRadius: 20,
            padding: "48px 40px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 24,
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: -60,
              right: -60,
              width: 200,
              height: 200,
              borderRadius: "50%",
              background:
                "radial-gradient(ellipse, rgba(127,119,221,0.1) 0%, transparent 70%)",
            }}
          />
          <div>
            <h3
              style={{
                fontSize: "clamp(20px, 2.5vw, 30px)",
                fontWeight: 800,
                color: "#fff",
                letterSpacing: -0.8,
                marginBottom: 8,
              }}
            >
              Ready to start simulating?
            </h3>
            <p
              style={{
                fontSize: 14,
                color: "rgba(255,255,255,0.45)",
              }}
            >
              No installation. No account required to try. Open your browser and
              simulate.
            </p>
          </div>
          <div
            className="features-cta-buttons"
            style={{ display: "flex", gap: 12, flexShrink: 0 }}
          >
            <Link
              href="/"
              style={{
                padding: "12px 24px",
                borderRadius: 10,
                background: "linear-gradient(135deg, #7F77DD, #378ADD)",
                color: "#fff",
                fontSize: 14,
                fontWeight: 700,
                textDecoration: "none",
                boxShadow: "0 0 24px rgba(127,119,221,0.35)",
              }}
            >
              🚀 Try Now — Free
            </Link>
            <Link
              href="/auth/signup"
              style={{
                padding: "12px 24px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.12)",
                color: "rgba(255,255,255,0.8)",
                fontSize: 14,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
      <style>{`
        #features { padding: 120px 6vw; }
        @media (max-width: 768px) {
          #features { padding: 72px 20px !important; }
          .features-grid { grid-template-columns: 1fr !important; }
          .features-cta { flex-direction: column !important; padding: 32px 24px !important; }
          .features-cta-buttons { flex-direction: column !important; width: 100%; }
          .features-cta-buttons a { text-align: center; }
          .robot-grid { grid-template-columns: 1fr 1fr !important; }
        }
        @media (max-width: 480px) {
          .robot-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
