"use client";

import { useState, useEffect, useTransition, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { startTutorial, submitTutorial } from "@/app/actions/tutorial";
import {
  getMyRobotDesigns,
  deleteRobotDesign,
  SavedDesignSummary,
} from "@/app/actions/robotDesigns";
import QuizQuestion from "@/components/tutorial/QuizQuestion";
import { UR5, SCARA, PLANAR_3DOF } from "@/config/robots";

const CORRECT_ANSWERS: Record<string, string> = {
  q1: "d",
  q2: "b",
  q3: "a",
  q4: "c",
  q5: "d",
};

// Set at 40% based on real observed baseline performance: stock UR5 scores
// ~48-58% across runs (random target generation causes ~10% run-to-run
// variance), so 60% was an unverified guess that even the reference robot
// couldn't reliably clear. 40% still requires a genuinely functional
// design — a badly broken/unreachable geometry would score much lower —
// while leaving headroom for the solver's natural variance.
const MIN_IK_SUCCESS_RATE = 40;

// Mirrors the isCustomDesign() check in robotDesigns.ts server action —
// re-derived client-side here since we only stored the DH table, not a
// separate "isCustom" flag, on the saved row.
function isCustomDHTable(
  dhParams: SavedDesignSummary["dh_parameters"],
): boolean {
  const stocks = [UR5, SCARA, PLANAR_3DOF];
  for (const stock of stocks) {
    if (stock.joints.length !== dhParams.length) continue;
    const identical = stock.joints.every((stockJoint, i) => {
      const p = dhParams[i];
      const s = stockJoint.dhParams;
      return (
        Math.abs(p.a - s.a) < 0.001 &&
        Math.abs(p.d - s.d) < 0.001 &&
        Math.abs(p.alpha - s.alpha) < 0.001
      );
    });
    if (identical) return false;
  }
  return true;
}

export default function Tutorial10() {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [designs, setDesigns] = useState<SavedDesignSummary[]>([]);
  const [loadingDesigns, setLoadingDesigns] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<{
    score: number;
    passed: boolean;
    quizPassed: boolean;
    handsOnPassed: boolean;
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (designId: string) => {
    if (submitted) return; // don't allow mutating designs after grading
    if (!confirm("Delete this saved design? This can't be undone.")) return;
    setDeletingId(designId);
    const res = await deleteRobotDesign(designId);
    if (res.success) {
      await refreshDesigns();
    } else {
      setError(res.error ?? "Failed to delete design");
    }
    setDeletingId(null);
  };

  useEffect(() => {
    startTutorial(10);
  }, []);

  const refreshDesigns = useCallback(async () => {
    setLoadingDesigns(true);
    const res = await getMyRobotDesigns();
    if (res.success) setDesigns(res.designs ?? []);
    setLoadingDesigns(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshDesigns();
  }, [refreshDesigns]);

  // A qualifying design: custom DH table AND IK success rate >= threshold.
  const qualifyingDesign = designs.find((d) => {
    const custom = isCustomDHTable(d.dh_parameters);
    const successRate = d.benchmark_results?.ik?.successRate ?? 0;
    return custom && successRate >= MIN_IK_SUCCESS_RATE;
  });

  const handleSelect = (questionId: string, value: string | number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: String(value) }));
  };

  const allAnswered = Object.keys(CORRECT_ANSWERS).every((qId) => answers[qId]);
  const canSubmit = allAnswered && !!qualifyingDesign;

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      const res = await submitTutorial({
        tutorialNumber: 10,
        answers,
        correctAnswers: CORRECT_ANSWERS,
        handsOnTask: {
          value: qualifyingDesign ? 1 : 0,
          min: 1,
          max: 1,
          weightPercent: 30,
        },
      });

      if (!res.success) {
        setError(res.error ?? "Something went wrong");
        return;
      }

      setSubmitted(true);
      setResult({
        score: res.score!,
        passed: res.passed!,
        quizPassed: res.quizPassed!,
        handsOnPassed: res.handsOnPassed!,
      });
    });
  };

  return (
    <div style={{ minHeight: "100vh", background: "#0a0a0a", color: "#fff" }}>
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "48px 24px" }}>
        <Link
          href="/tutorials"
          style={{
            fontSize: 13,
            color: "rgba(255,255,255,0.4)",
            textDecoration: "none",
            display: "inline-block",
            marginBottom: 20,
          }}
        >
          ← Back to Tutorials
        </Link>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "5px 14px",
            borderRadius: 999,
            background: "rgba(251,191,36,0.1)",
            border: "1px solid rgba(251,191,36,0.25)",
            marginBottom: 16,
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, color: "#FBBF24" }}>
            🏆 CAPSTONE
          </span>
        </div>

        <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 8 }}>
          Design Your Own Robot Arm
        </h1>
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 40,
          }}
        >
          Everything from Tutorials 1-9 comes together here — design a genuinely
          custom manipulator, then prove it works.
        </p>

        {/* ── Recap ─────────────────────────────────────────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            What You&apos;ve Learned
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            Coordinate frames and transforms (T1) gave you the language. DH
            parameters (T2) gave you a way to describe any manipulator&apos;s
            geometry in just 4 numbers per joint. Forward and inverse kinematics
            (T3-T4) let you compute and solve for poses. Workspace analysis (T5)
            and singularities (T6) taught you how to evaluate a design&apos;s
            reach and dexterity. Trajectory planning (T7) and dynamics (T8)
            covered how the robot actually moves and what it costs in torque.
            Sensors (T9) closed the loop between commanded and actual state. Now
            you&apos;ll apply all of it.
          </p>
        </section>

        {/* ── Requirements ──────────────────────────────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            Capstone Requirements
          </h2>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "12px 16px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <span style={{ fontSize: 18 }}>1️⃣</span>
              <span style={{ fontSize: 13, color: "rgba(255,255,255,0.7)" }}>
                Open the main{" "}
                <strong style={{ color: "#fff" }}>Simulator</strong> and use the{" "}
                <strong style={{ color: "#fff" }}>DH Editor panel</strong> to
                design a custom robot — edit at least one joint&apos;s{" "}
                <code>a</code>, <code>d</code>, or <code>α</code> away from
                every stock robot&apos;s values.
              </span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "12px 16px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <span style={{ fontSize: 18 }}>2️⃣</span>
              <span style={{ fontSize: 13, color: "rgba(255,255,255,0.7)" }}>
                Run the{" "}
                <strong style={{ color: "#fff" }}>Benchmark suite</strong> on
                your design — achieve at least{" "}
                <strong style={{ color: "#fff" }}>
                  {MIN_IK_SUCCESS_RATE}% IK success rate
                </strong>
                , proving your design is actually usable, not just geometrically
                valid.
              </span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "12px 16px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <span style={{ fontSize: 18 }}>3️⃣</span>
              <span style={{ fontSize: 13, color: "rgba(255,255,255,0.7)" }}>
                Click <strong style={{ color: "#fff" }}>Save Design</strong>{" "}
                (top of the simulator) to submit it here.
              </span>
            </div>
          </div>

          <Link
            href="/simulation"
            style={{
              display: "inline-block",
              marginTop: 20,
              padding: "12px 24px",
              borderRadius: 10,
              background: "linear-gradient(135deg, #7F77DD, #378ADD)",
              color: "#fff",
              fontSize: 13,
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            🚀 Open Simulator
          </Link>
        </section>

        {/* ── Design status ─────────────────────────────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            Your Saved Designs{" "}
            <span style={{ fontSize: 12, color: "#FBBF24", fontWeight: 600 }}>
              (30% of grade)
            </span>
          </h2>

          <button
            onClick={refreshDesigns}
            disabled={loadingDesigns}
            style={{
              fontSize: 11,
              color: "rgba(255,255,255,0.4)",
              background: "none",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 6,
              padding: "4px 10px",
              cursor: "pointer",
              marginBottom: 12,
            }}
          >
            {loadingDesigns ? "Checking..." : "↻ Refresh"}
          </button>

          {designs.length === 0 && !loadingDesigns && (
            <p style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>
              No designs saved yet. Complete the steps above, then come back and
              refresh.
            </p>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {designs.map((d) => {
              const custom = isCustomDHTable(d.dh_parameters);
              const successRate = d.benchmark_results?.ik?.successRate ?? 0;
              const qualifies = custom && successRate >= MIN_IK_SUCCESS_RATE;
              return (
                <div
                  key={d.id}
                  style={{
                    padding: "12px 14px",
                    borderRadius: 10,
                    background: qualifies
                      ? "rgba(29,158,117,0.06)"
                      : "rgba(255,255,255,0.02)",
                    border: `1px solid ${qualifies ? "rgba(29,158,117,0.25)" : "rgba(255,255,255,0.06)"}`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: 4,
                    }}
                  >
                    <span
                      style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}
                    >
                      {d.name}
                    </span>
                    {qualifies && (
                      <span
                        style={{
                          fontSize: 11,
                          color: "#1D9E75",
                          fontWeight: 700,
                        }}
                      >
                        ✓ Qualifies
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div
                      style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}
                    >
                      {custom ? "Custom design" : "Matches a stock robot"} · IK
                      success: {successRate.toFixed(1)}%
                    </div>
                    {!submitted && (
                      <button
                        onClick={() => handleDelete(d.id)}
                        disabled={deletingId === d.id}
                        style={{
                          fontSize: 10,
                          color: "#EF4444",
                          background: "none",
                          border: "1px solid rgba(239,68,68,0.25)",
                          borderRadius: 6,
                          padding: "3px 8px",
                          cursor:
                            deletingId === d.id ? "not-allowed" : "pointer",
                          opacity: deletingId === d.id ? 0.5 : 1,
                        }}
                      >
                        {deletingId === d.id ? "Deleting..." : "Delete"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── Quiz ──────────────────────────────────────────────────────────── */}
        <section>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 16 }}>
            Check Your Understanding
          </h2>

          <QuizQuestion
            questionId="q1"
            questionText="1. Why is IK success rate used as a capstone pass criterion instead of just checking the DH table is valid?"
            options={[
              {
                value: "a",
                label: "It isn't — any valid DH table passes automatically",
              },
              {
                value: "b",
                label: "IK success rate has nothing to do with design quality",
              },
              {
                value: "c",
                label: "It's arbitrary and could be any other benchmark",
              },
              {
                value: "d",
                label:
                  "A geometrically valid design can still be practically unusable if it's hard to solve IK for — success rate proves real usability",
              },
            ]}
            selectedValue={answers.q1}
            onSelect={handleSelect}
            isCorrect={
              submitted ? answers.q1 === CORRECT_ANSWERS.q1 : undefined
            }
            disabled={submitted}
          />

          <QuizQuestion
            questionId="q2"
            questionText="2. Why does the capstone require the design to differ from every stock robot's DH parameters?"
            options={[
              { value: "a", label: "Stock robots are technically invalid" },
              {
                value: "b",
                label:
                  "To ensure the student actually designed something, not just re-saved an existing config",
              },
              {
                value: "c",
                label: "It's a technical limitation of the database",
              },
              { value: "d", label: "Stock robots can't run benchmarks" },
            ]}
            selectedValue={answers.q2}
            onSelect={handleSelect}
            isCorrect={
              submitted ? answers.q2 === CORRECT_ANSWERS.q2 : undefined
            }
            disabled={submitted}
          />

          <QuizQuestion
            questionId="q3"
            questionText="3. Which prior tutorial's concepts are MOST directly exercised by editing DH parameters in the capstone?"
            options={[
              { value: "a", label: "Tutorial 2 (DH Parameters)" },
              { value: "b", label: "Tutorial 9 (Sensors)" },
              { value: "c", label: "Tutorial 1 only" },
              { value: "d", label: "None of the prior tutorials relate" },
            ]}
            selectedValue={answers.q3}
            onSelect={handleSelect}
            isCorrect={
              submitted ? answers.q3 === CORRECT_ANSWERS.q3 : undefined
            }
            disabled={submitted}
          />

          <QuizQuestion
            questionId="q4"
            questionText="4. If your custom design scores a low IK success rate, what does that most likely indicate?"
            options={[
              {
                value: "a",
                label: "A bug in RoboSim unrelated to your design",
              },
              { value: "b", label: "Nothing — success rate is random" },
              {
                value: "c",
                label:
                  "The geometry makes many targets difficult or impossible to reach — a real design flaw worth investigating",
              },
              {
                value: "d",
                label:
                  "The design is definitely correct and should be submitted anyway",
              },
            ]}
            selectedValue={answers.q4}
            onSelect={handleSelect}
            isCorrect={
              submitted ? answers.q4 === CORRECT_ANSWERS.q4 : undefined
            }
            disabled={submitted}
          />

          <QuizQuestion
            questionId="q5"
            questionText="5. What table does RoboSim store your saved capstone design in?"
            options={[
              { value: "a", label: "tutorial_progress" },
              { value: "b", label: "payments" },
              { value: "c", label: "profiles" },
              { value: "d", label: "robot_designs" },
            ]}
            selectedValue={answers.q5}
            onSelect={handleSelect}
            isCorrect={
              submitted ? answers.q5 === CORRECT_ANSWERS.q5 : undefined
            }
            disabled={submitted}
          />

          {error && (
            <div
              style={{
                fontSize: 12,
                color: "#EF4444",
                background: "rgba(239,68,68,0.08)",
                border: "1px solid rgba(239,68,68,0.25)",
                borderRadius: 8,
                padding: "10px 12px",
                marginBottom: 16,
              }}
            >
              {error}
            </div>
          )}

          {!submitted ? (
            <button
              onClick={handleSubmit}
              disabled={!canSubmit || isPending}
              style={{
                padding: "12px 28px",
                borderRadius: 10,
                border: "none",
                background: canSubmit
                  ? "linear-gradient(135deg, #FBBF24, #D85A30)"
                  : "rgba(251,191,36,0.2)",
                color: "#0a0a0a",
                fontSize: 14,
                fontWeight: 700,
                cursor: canSubmit && !isPending ? "pointer" : "not-allowed",
                opacity: isPending ? 0.6 : 1,
              }}
            >
              {isPending
                ? "Grading..."
                : !qualifyingDesign
                  ? "Save a qualifying design first"
                  : "Submit Capstone"}
            </button>
          ) : (
            <div
              style={{
                background: result?.passed
                  ? "rgba(251,191,36,0.08)"
                  : "rgba(239,68,68,0.08)",
                border: `1px solid ${result?.passed ? "rgba(251,191,36,0.3)" : "rgba(239,68,68,0.25)"}`,
                borderRadius: 14,
                padding: "24px",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontSize: 32,
                  fontWeight: 800,
                  color: result?.passed ? "#FBBF24" : "#EF4444",
                  marginBottom: 6,
                }}
              >
                {result?.score}%
              </div>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 800,
                  color: "#fff",
                  marginBottom: 4,
                }}
              >
                {result?.passed
                  ? "🎉 Course Complete!"
                  : "Not quite — try again"}
              </div>
              <p
                style={{
                  fontSize: 12,
                  color: "rgba(255,255,255,0.4)",
                  marginBottom: 16,
                }}
              >
                {result?.passed
                  ? "You've completed all 10 RoboSim tutorials."
                  : !result?.quizPassed && !result?.handsOnPassed
                    ? "You need to pass both the quiz (50%+) and have a qualifying saved design."
                    : !result?.quizPassed
                      ? "Your design qualifies, but the quiz needs at least 50% correct."
                      : "The quiz passed, but no qualifying design was found — check the requirements above."}
              </p>
              <div
                style={{ display: "flex", gap: 10, justifyContent: "center" }}
              >
                {result?.passed ? (
                  <button
                    onClick={() => router.push("/tutorials")}
                    style={{
                      padding: "10px 22px",
                      borderRadius: 9,
                      border: "none",
                      background: "linear-gradient(135deg, #FBBF24, #D85A30)",
                      color: "#0a0a0a",
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Back to Tutorials
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setResult(null);
                      setAnswers({});
                      refreshDesigns();
                    }}
                    style={{
                      padding: "10px 22px",
                      borderRadius: 9,
                      border: "none",
                      background: "linear-gradient(135deg, #7F77DD, #378ADD)",
                      color: "#fff",
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Retake Quiz
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
