"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, useEffect } from "react";

const HeroCanvas = dynamic(() => import("./HeroCanvas"), {
  ssr: false,
  loading: () => (
    <div style={{ width: "100%", height: "100%", background: "#0a0a0a" }} />
  ),
});

const STATS = [
  { value: "6-DOF", label: "Full IK Solver" },
  { value: "20+", label: "Research Panels" },
  { value: "10", label: "Guided Tutorials" },
  { value: "0", label: "Installation Needed" },
];

const PILLS = [
  { icon: "🎯", text: "Inverse Kinematics" },
  { icon: "🦾", text: "Multi-Robot Mode" },
  { icon: "📡", text: "ROS2 Bridge" },
  { icon: "🔬", text: "Sensor Simulation" },
  { icon: "🏁", text: "Benchmark Suite" },
  { icon: "🐍", text: "Python Bridge" },
];

export default function Hero() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  return (
    <section
      style={{
        position: "relative",
        width: "100%",
        height: "100vh",
        minHeight: 700,
        overflow: "hidden",
        background: "#0a0a0a",
      }}
    >
      {/* Three.js canvas — full background */}
      <div style={{ position: "absolute", inset: 0, zIndex: 0 }}>
        <HeroCanvas />
      </div>

      {/* Radial vignette overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          background: isMobile
            ? "rgba(10,10,10,0.82)"
            : "radial-gradient(ellipse at 60% 50%, transparent 30%, rgba(10,10,10,0.75) 100%)",
        }}
      />

      {/* Left side content */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 2,
          display: "flex",
          alignItems: isMobile ? "flex-start" : "center",
          padding: isMobile ? "80px 24px 24px" : "0 6vw",
          paddingTop: isMobile ? 80 : 64,
          overflowY: isMobile ? "auto" : "hidden",
        }}
      >
        <div style={{ maxWidth: 620, width: "100%" }}>
          {/* Top badge */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 14px",
              borderRadius: 999,
              background: "rgba(127,119,221,0.12)",
              border: "1px solid rgba(127,119,221,0.35)",
              marginBottom: 28,
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: "#1D9E75",
                boxShadow: "0 0 8px #1D9E75",
                display: "inline-block",
              }}
            />
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: "rgba(255,255,255,0.75)",
                letterSpacing: 0.8,
                textTransform: "uppercase",
              }}
            >
              Browser-Based · Research Grade · Open Education
            </span>
          </div>

          {/* Main heading */}
          <h1
            style={{
              fontSize: "clamp(38px, 5.5vw, 68px)",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: -2,
              color: "#fff",
              margin: 0,
              marginBottom: 8,
            }}
          >
            Simulate Robot Arms
          </h1>
          <h1
            style={{
              fontSize: "clamp(38px, 5.5vw, 68px)",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: -2,
              margin: 0,
              marginBottom: 24,
              background:
                "linear-gradient(90deg, #7F77DD 0%, #378ADD 50%, #1D9E75 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            In Your Browser.
          </h1>

          {/* Subtext */}
          <p
            style={{
              fontSize: "clamp(15px, 1.5vw, 18px)",
              color: "rgba(255,255,255,0.55)",
              lineHeight: 1.7,
              marginBottom: 36,
              maxWidth: 520,
            }}
          >
            A full 6-DOF robot arm simulator with forward/inverse kinematics,
            real-time dynamics, sensor simulation, and a structured 10-tutorial
            learning system. No installation. Just open and simulate.
          </p>

          {/* CTA buttons */}
          <div
            style={{
              display: "flex",
              gap: 14,
              flexWrap: "wrap",
              marginBottom: 48,
            }}
          >
            <Link
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "14px 28px",
                borderRadius: 12,
                background: "linear-gradient(135deg, #7F77DD, #378ADD)",
                color: "#fff",
                fontSize: 15,
                fontWeight: 700,
                textDecoration: "none",
                boxShadow: "0 0 30px rgba(127,119,221,0.4)",
                transition: "all 0.2s ease",
              }}
            >
              🚀 Launch Simulator
            </Link>

            <Link
              href="/auth/signup"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "14px 28px",
                borderRadius: 12,
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.15)",
                color: "rgba(255,255,255,0.85)",
                fontSize: 15,
                fontWeight: 600,
                textDecoration: "none",
                backdropFilter: "blur(10px)",
              }}
            >
              📚 Start Learning Free
            </Link>
          </div>

          {/* Feature pills */}
          <div
            style={{
              display: isMobile ? "none" : "flex",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: 48,
            }}
          >
            {PILLS.map((pill) => (
              <div
                key={pill.text}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "5px 12px",
                  borderRadius: 8,
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.09)",
                  fontSize: 12,
                  color: "rgba(255,255,255,0.55)",
                  fontWeight: 500,
                }}
              >
                <span>{pill.icon}</span>
                {pill.text}
              </div>
            ))}
          </div>

          {/* Stats row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: isMobile ? 12 : 32,
              paddingTop: 24,
              borderTop: "1px solid rgba(255,255,255,0.07)",
            }}
          >
            {STATS.map((stat) => (
              <div key={stat.label}>
                <div
                  style={{
                    fontSize: 26,
                    fontWeight: 800,
                    color: "#fff",
                    letterSpacing: -1,
                    lineHeight: 1,
                    marginBottom: 4,
                    background: "linear-gradient(135deg, #7F77DD, #1D9E75)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                  }}
                >
                  {stat.value}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: "rgba(255,255,255,0.4)",
                    fontWeight: 500,
                    letterSpacing: 0.3,
                  }}
                >
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
