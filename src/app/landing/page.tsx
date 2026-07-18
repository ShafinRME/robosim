import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import Features from "@/components/landing/Features";
import Reviews from "@/components/landing/Reviews";
import BenchmarkShowcase from "@/components/landing/BenchmarkShowcase";
import FeedbackForm from "@/components/landing/FeedbackForm";
import Footer from "@/components/landing/Footer";
import SmoothHashScroll from "@/components/landing/SmoothHashScroll";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let defaultName = "";
  const defaultEmail = user?.email ?? "";
  let cooldownUntil: string | null = null;

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("first_name, last_name, role")
      .eq("id", user.id)
      .single();
    if (profile)
      defaultName = `${profile.first_name} ${profile.last_name}`.trim();

    // Only normal-tier users have a cooldown — matches the same lookup
    // Navbar.tsx does, kept in sync so Hero's button shows the identical
    // state as the nav's Launch Simulator button.
    if (profile?.role === "normal") {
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
    <div
      style={{
        background: "#0a0a0a",
        minHeight: "100vh",
        color: "#fff",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      <Navbar />
      <SmoothHashScroll />

      <main style={{ paddingTop: 64 }}>
        {/* Hero — full viewport Three.js */}
        <Hero isLoggedIn={!!user} cooldownUntil={cooldownUntil} />

        {/* Features — 20+ panels showcase */}
        <Features />

        {/* Benchmark showcase — Day 43 */}
        <BenchmarkShowcase />

        {/* Tutorials preview — Day 41 */}
        <section
          id="tutorials"
          style={{
            padding: "120px 6vw",
            background: "#080810",
            borderTop: "1px solid rgba(255,255,255,0.05)",
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "5px 14px",
                borderRadius: 999,
                background: "rgba(29,158,117,0.1)",
                border: "1px solid rgba(29,158,117,0.25)",
                marginBottom: 20,
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#1D9E75",
                  letterSpacing: 1.5,
                  textTransform: "uppercase",
                }}
              >
                10 Structured Tutorials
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
              Learn Robot Kinematics
              <br />
              <span
                style={{
                  background: "linear-gradient(90deg, #1D9E75, #378ADD)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                By Building One.
              </span>
            </h2>
            <p
              style={{
                fontSize: 15,
                color: "rgba(255,255,255,0.4)",
                maxWidth: 480,
                margin: "0 auto 48px",
                lineHeight: 1.7,
              }}
            >
              From forward kinematics to a custom robot design — 10 guided
              tutorials with auto-graded challenges and a completion
              certificate.
            </p>

            {/* Tutorial cards preview */}
            <div
              className="tutorial-grid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                gap: 14,
                maxWidth: 960,
                margin: "0 auto",
              }}
            >
              {[
                { n: "01", title: "Meet the Robot", color: "#7F77DD" },
                { n: "02", title: "Forward Kinematics", color: "#378ADD" },
                { n: "03", title: "Inverse Kinematics", color: "#1D9E75" },
                { n: "04", title: "DH Parameters", color: "#D85A30" },
                { n: "05", title: "Singularity", color: "#EF4444" },
                { n: "06", title: "Trajectory Planning", color: "#FBBF24" },
                { n: "07", title: "Sensor Simulation", color: "#7F77DD" },
                { n: "08", title: "Multi-Robot", color: "#1D9E75" },
                { n: "09", title: "URDF Import", color: "#D4537E" },
                { n: "10", title: "Capstone Design", color: "#378ADD" },
              ].map((t) => (
                <div
                  key={t.n}
                  style={{
                    background: `${t.color}08`,
                    border: `1px solid ${t.color}22`,
                    borderRadius: 12,
                    padding: "20px 16px",
                    textAlign: "left",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      fontSize: 28,
                      fontWeight: 800,
                      color: `${t.color}30`,
                      lineHeight: 1,
                      marginBottom: 8,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {t.n}
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "rgba(255,255,255,0.75)",
                      lineHeight: 1.4,
                    }}
                  >
                    {t.title}
                  </div>
                  <div
                    style={{
                      position: "absolute",
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: 2,
                      background: `linear-gradient(90deg, ${t.color}60, transparent)`,
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing — Day 45 */}
        <section
          id="pricing"
          style={{
            padding: "120px 6vw",
            background: "#0a0a0a",
            borderTop: "1px solid rgba(255,255,255,0.05)",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: 60 }}>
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
                Simple Pricing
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
              Start Free.
              <br />
              <span
                style={{
                  background: "linear-gradient(90deg, #FBBF24, #D85A30)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                Upgrade When Ready.
              </span>
            </h2>
          </div>

          {/* Pricing cards */}
          <div
            className="pricing-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 20,
              maxWidth: 900,
              margin: "0 auto",
            }}
          >
            {/* Free plan */}
            <div
              style={{
                background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 20,
                padding: "36px 32px",
              }}
            >
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: "rgba(255,255,255,0.5)",
                  letterSpacing: 1,
                  textTransform: "uppercase",
                  marginBottom: 12,
                }}
              >
                Free
              </div>
              <div
                style={{
                  fontSize: 42,
                  fontWeight: 800,
                  color: "#fff",
                  letterSpacing: -2,
                  marginBottom: 4,
                }}
              >
                ৳0
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "rgba(255,255,255,0.3)",
                  marginBottom: 28,
                }}
              >
                forever
              </div>
              {[
                "45-min simulation sessions",
                "6-hour cooldown",
                "Tutorials 1–5",
                "All simulator panels",
                "1 free trial (2 hours)",
              ].map((f) => (
                <div
                  key={f}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 12,
                    fontSize: 13,
                    color: "rgba(255,255,255,0.55)",
                  }}
                >
                  <span style={{ color: "#1D9E75", fontSize: 14 }}>✓</span>
                  {f}
                </div>
              ))}
              <div
                style={{
                  marginTop: 28,
                  padding: "11px 0",
                  borderRadius: 10,
                  border: "1px solid rgba(255,255,255,0.12)",
                  background: "rgba(255,255,255,0.03)",
                  color: "rgba(255,255,255,0.6)",
                  fontSize: 13,
                  fontWeight: 600,
                  textAlign: "center",
                  cursor: "pointer",
                }}
              >
                Get Started Free
              </div>
            </div>

            {/* Premium plan */}
            <div
              style={{
                background:
                  "linear-gradient(135deg, rgba(127,119,221,0.1), rgba(55,138,221,0.08))",
                border: "1px solid rgba(127,119,221,0.35)",
                borderRadius: 20,
                padding: "36px 32px",
                position: "relative",
                overflow: "hidden",
              }}
            >
              {/* Popular badge */}
              <div
                style={{
                  position: "absolute",
                  top: 20,
                  right: 20,
                  fontSize: 10,
                  fontWeight: 700,
                  color: "#fff",
                  background: "linear-gradient(135deg, #7F77DD, #378ADD)",
                  borderRadius: 6,
                  padding: "3px 10px",
                  letterSpacing: 0.5,
                }}
              >
                POPULAR
              </div>
              <div
                style={{
                  position: "absolute",
                  top: -40,
                  right: -40,
                  width: 150,
                  height: 150,
                  borderRadius: "50%",
                  background:
                    "radial-gradient(ellipse, rgba(127,119,221,0.15) 0%, transparent 70%)",
                }}
              />

              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: "#7F77DD",
                  letterSpacing: 1,
                  textTransform: "uppercase",
                  marginBottom: 12,
                }}
              >
                Premium
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 6,
                  marginBottom: 4,
                }}
              >
                <span
                  style={{
                    fontSize: 42,
                    fontWeight: 800,
                    color: "#fff",
                    letterSpacing: -2,
                  }}
                >
                  ৳300
                </span>
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "rgba(255,255,255,0.3)",
                  marginBottom: 28,
                }}
              >
                per month · via SSLCommerz
              </div>

              {[
                "Unlimited simulation time",
                "All 10 tutorials + capstone",
                "All data export features",
                "Benchmark reports saved",
                "Completion certificate PDF",
                "Research dataset access",
                "Priority support",
              ].map((f) => (
                <div
                  key={f}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 12,
                    fontSize: 13,
                    color: "rgba(255,255,255,0.7)",
                  }}
                >
                  <span style={{ color: "#7F77DD", fontSize: 14 }}>✓</span>
                  {f}
                </div>
              ))}

              <Link
                href="/payment"
                style={{
                  display: "block",
                  marginTop: 28,
                  padding: "12px 0",
                  borderRadius: 10,
                  background: "linear-gradient(135deg, #7F77DD, #378ADD)",
                  color: "#fff",
                  fontSize: 13,
                  fontWeight: 700,
                  textAlign: "center",
                  cursor: "pointer",
                  boxShadow: "0 0 24px rgba(127,119,221,0.35)",
                  textDecoration: "none",
                }}
              >
                Upgrade to Premium
              </Link>
            </div>
          </div>
        </section>

        {/* Reviews */}
        <Reviews />

        {/* Feedback */}
        <section
          id="feedback"
          style={{
            padding: "120px 6vw",
            background: "#080810",
            borderTop: "1px solid rgba(255,255,255,0.05)",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: 48 }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "5px 14px",
                borderRadius: 999,
                background: "rgba(29,158,117,0.1)",
                border: "1px solid rgba(29,158,117,0.25)",
                marginBottom: 20,
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#1D9E75",
                  letterSpacing: 1.5,
                  textTransform: "uppercase",
                }}
              >
                We&apos;re Listening
              </span>
            </div>
            <h2
              style={{
                fontSize: "clamp(24px, 3vw, 40px)",
                fontWeight: 800,
                color: "#fff",
                letterSpacing: -1,
              }}
            >
              Share Your Thoughts
            </h2>
          </div>
          <FeedbackForm defaultName={defaultName} defaultEmail={defaultEmail} />
        </section>
      </main>

      <Footer />

      <style>{`
        #features,
        #benchmark,
        #tutorials,
        #pricing,
        #reviews,
        #feedback {
          scroll-margin-top: 80px;
        }
        #tutorials {
          padding: 120px 6vw;
        }
        #pricing {
          padding: 120px 6vw;
        }
        #reviews {
          padding: 120px 6vw;
        }
        #feedback {
          padding: 120px 6vw;
        }
        .tutorial-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 14px;
          max-width: 960px;
          margin: 0 auto;
        }
        @media (max-width: 768px) {
          #tutorials { padding: 72px 20px; }
          #pricing { padding: 72px 20px; }
          #reviews { padding: 60px 20px; }
          #feedback { padding: 60px 20px; }
          .tutorial-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 10px !important;
          }
          .pricing-grid {
            grid-template-columns: 1fr !important;
            max-width: 100% !important;
          }
        }
        @media (max-width: 480px) {
          .tutorial-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
      `}</style>
    </div>
  );
}
