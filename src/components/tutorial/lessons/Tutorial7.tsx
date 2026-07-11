"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { startTutorial, submitTutorial } from "@/app/actions/tutorial";
import QuizQuestion from "@/components/tutorial/QuizQuestion";
import TutorialTrajectoryViewer from "@/components/tutorial/TutorialTrajectoryViewer";

const CORRECT_ANSWERS: Record<string, string> = {
  q1: "d",
  q2: "b",
  q3: "a",
  q4: "c",
  q5: "d",
};

export default function Tutorial7() {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [bothCorrect, setBothCorrect] = useState<boolean | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<{
    score: number;
    passed: boolean;
    quizPassed: boolean;
    handsOnPassed: boolean;
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [viewerResetKey, setViewerResetKey] = useState(0);

  useEffect(() => {
    startTutorial(7);
  }, []);

  const handleSelect = (questionId: string, value: string | number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: String(value) }));
  };

  const allAnswered = Object.keys(CORRECT_ANSWERS).every((qId) => answers[qId]);
  const canSubmit = allAnswered && bothCorrect === true;

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      const res = await submitTutorial({
        tutorialNumber: 7,
        answers,
        correctAnswers: CORRECT_ANSWERS,
        handsOnTask: {
          value: bothCorrect ? 1 : 0,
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
            background: "rgba(127,119,221,0.1)",
            border: "1px solid rgba(127,119,221,0.25)",
            marginBottom: 16,
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, color: "#7F77DD" }}>
            TUTORIAL 7
          </span>
        </div>

        <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 8 }}>
          Trajectory Planning
        </h1>
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 40,
          }}
        >
          Reaching a target is only half the problem — how you get there matters
          just as much as where you end up.
        </p>

        {/* ── Theory Section 1: Why motion profile matters ─────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            1. Position Isn&apos;t Enough — Motion Matters
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            In Tutorials 3-4, you solved for a target joint configuration. But a
            real controller can&apos;t just teleport the arm there — it needs a{" "}
            <strong style={{ color: "#fff" }}>trajectory</strong>: a
            time-parameterized path from start to end. The <em>shape</em> of
            that path — how velocity and acceleration change over time — has
            real physical consequences. A jerky profile wears out motors faster
            and can damage delicate payloads; a smooth one doesn&apos;t.
          </p>
        </section>

        {/* ── Theory Section 2: Four profiles compared ──────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            2. Four Motion Profiles
          </h2>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
              marginBottom: 12,
            }}
          >
            {[
              {
                name: "Linear",
                color: "#EF4444",
                desc: "Constant velocity for the entire move — jumps to full speed instantly at t=0 and stops instantly at t=T. Simple, but physically unrealistic: real motors can't produce infinite acceleration.",
              },
              {
                name: "Cubic",
                color: "#FBBF24",
                desc: "Zero velocity at both endpoints, but nonzero acceleration at t=0 — a small 'kick' at the start. Smoother than linear, still not ideal for precision work.",
              },
              {
                name: "Trapezoidal",
                color: "#378ADD",
                desc: "Accelerate, cruise at constant speed, decelerate. The industry standard for industrial robots (KUKA, ABB, Fanuc) — predictable and easy to tune.",
              },
              {
                name: "Minimum Jerk",
                color: "#1D9E75",
                desc: "Minimizes the rate of change of acceleration (jerk) — zero velocity AND zero acceleration at both endpoints. The smoothest possible profile, and the one that best matches how humans naturally move their arms.",
              },
            ].map((p) => (
              <div
                key={p.name}
                style={{
                  background: `${p.color}08`,
                  border: `1px solid ${p.color}22`,
                  borderRadius: 10,
                  padding: "12px 16px",
                }}
              >
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: p.color,
                    marginBottom: 4,
                  }}
                >
                  {p.name}
                </div>
                <div
                  style={{
                    fontSize: 13,
                    lineHeight: 1.6,
                    color: "rgba(255,255,255,0.6)",
                  }}
                >
                  {p.desc}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Theory Section 3: Why smoothness matters mathematically ──────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            3. Reading Velocity and Acceleration at the Endpoints
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            The real distinguishing feature between these profiles isn&apos;t
            their overall shape — it&apos;s their{" "}
            <strong style={{ color: "#fff" }}>
              behavior right at the start and end
            </strong>
            . Ask two questions about any profile at t=0: is the velocity zero
            (does it start from rest)? Is the acceleration also zero (does it
            start from rest <em>smoothly</em>, with no sudden jolt)? Only one of
            the four profiles answers &quot;yes&quot; to both. You&apos;ll
            identify it yourself in the task below — by running each profile and
            reasoning about what you observe, not by memorizing a name.
          </p>
        </section>

        {/* ── Hands-on Task ─────────────────────────────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            4. Hands-On: Compare All Four Profiles{" "}
            <span style={{ fontSize: 12, color: "#FBBF24", fontWeight: 600 }}>
              (30% of grade)
            </span>
          </h2>
          <TutorialTrajectoryViewer
            key={viewerResetKey}
            onBothCorrectChange={setBothCorrect}
          />
        </section>

        {/* ── Quiz ──────────────────────────────────────────────────────────── */}
        <section>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 16 }}>
            Check Your Understanding
          </h2>

          <QuizQuestion
            questionId="q1"
            questionText="1. Why can't a real robot use a purely linear (constant velocity) trajectory in practice?"
            options={[
              { value: "a", label: "Linear trajectories are always slower" },
              { value: "b", label: "RoboSim doesn't support linear motion" },
              { value: "c", label: "It only works for prismatic joints" },
              {
                value: "d",
                label:
                  "It requires infinite acceleration at the start/end, which real motors can't produce",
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
            questionText="2. What are the three phases of a trapezoidal velocity profile?"
            options={[
              { value: "a", label: "Start, middle, end" },
              { value: "b", label: "Accelerate, cruise, decelerate" },
              { value: "c", label: "Fast, faster, fastest" },
              { value: "d", label: "Position, velocity, acceleration" },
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
            questionText="3. What does the minimum jerk trajectory actually minimize?"
            options={[
              {
                value: "a",
                label: "The rate of change of acceleration (jerk)",
              },
              { value: "b", label: "Total distance traveled" },
              { value: "c", label: "The number of waypoints" },
              { value: "d", label: "Joint torque directly" },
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
            questionText="4. Which industrial robot brands commonly use trapezoidal velocity profiles?"
            options={[
              { value: "a", label: "None — it's purely academic" },
              { value: "b", label: "Only research prototypes" },
              { value: "c", label: "KUKA, ABB, Fanuc" },
              { value: "d", label: "Only 3D printers" },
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
            questionText="5. What two conditions must BOTH be true at t=0 for a trajectory to be considered maximally smooth at the start?"
            options={[
              { value: "a", label: "Position=0 and time=0" },
              { value: "b", label: "Velocity is at its maximum" },
              { value: "c", label: "Acceleration is at its maximum" },
              { value: "d", label: "Velocity=0 AND acceleration=0" },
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
                  ? "linear-gradient(135deg, #7F77DD, #378ADD)"
                  : "rgba(127,119,221,0.2)",
                color: "#fff",
                fontSize: 14,
                fontWeight: 700,
                cursor: canSubmit && !isPending ? "pointer" : "not-allowed",
                opacity: isPending ? 0.6 : 1,
              }}
            >
              {isPending
                ? "Grading..."
                : bothCorrect !== true
                  ? "Complete the hands-on comparison above first"
                  : "Submit Answers"}
            </button>
          ) : (
            <div
              style={{
                background: result?.passed
                  ? "rgba(29,158,117,0.08)"
                  : "rgba(239,68,68,0.08)",
                border: `1px solid ${result?.passed ? "rgba(29,158,117,0.25)" : "rgba(239,68,68,0.25)"}`,
                borderRadius: 14,
                padding: "24px",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontSize: 32,
                  fontWeight: 800,
                  color: result?.passed ? "#1D9E75" : "#EF4444",
                  marginBottom: 6,
                }}
              >
                {result?.score}%
              </div>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#fff",
                  marginBottom: 4,
                }}
              >
                {result?.passed ? "Passed! 🎉" : "Not quite — try again"}
              </div>
              <p
                style={{
                  fontSize: 12,
                  color: "rgba(255,255,255,0.4)",
                  marginBottom: 16,
                }}
              >
                {result?.passed
                  ? "Tutorial 8 is now unlocked."
                  : !result?.quizPassed && !result?.handsOnPassed
                    ? "You need to pass both the quiz (50%+) and the hands-on task. Review the material and try again."
                    : !result?.quizPassed
                      ? "Your hands-on task passed, but the quiz needs at least 50% correct. Review the theory above and retake."
                      : "The quiz passed, but one or both profile identifications were wrong — run each profile again and watch carefully."}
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
                      background: "linear-gradient(135deg, #7F77DD, #378ADD)",
                      color: "#fff",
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
                      setBothCorrect(null);
                      setViewerResetKey((k) => k + 1);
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
