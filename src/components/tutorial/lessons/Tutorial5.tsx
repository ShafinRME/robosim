"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { startTutorial, submitTutorial } from "@/app/actions/tutorial";
import QuizQuestion from "@/components/tutorial/QuizQuestion";
import TutorialWorkspaceViewer from "@/components/tutorial/TutorialWorkspaceViewer";

const CORRECT_ANSWERS: Record<string, string> = {
  q1: "b",
  q2: "d",
  q3: "a",
  q4: "c",
  q5: "b",
};

export default function Tutorial5() {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [taskCorrect, setTaskCorrect] = useState<boolean | null>(null);
  const [submitted, setSubmitted] = useState(false);
  // Bumped on every retake — passed as TutorialWorkspaceViewer's React key
  // below, forcing a full remount so its internal state (generated stats,
  // selected range, workspace visibility) resets cleanly instead of
  // silently persisting a locked-in wrong answer from the previous attempt.
  const [viewerResetKey, setViewerResetKey] = useState(0);
  const [result, setResult] = useState<{
    score: number;
    passed: boolean;
    quizPassed: boolean;
    handsOnPassed: boolean;
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    startTutorial(5);
  }, []);

  const handleSelect = (questionId: string, value: string | number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: String(value) }));
  };

  const allAnswered = Object.keys(CORRECT_ANSWERS).every((qId) => answers[qId]);
  const canSubmit = allAnswered && taskCorrect !== null;

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      const res = await submitTutorial({
        tutorialNumber: 5,
        answers,
        correctAnswers: CORRECT_ANSWERS,
        handsOnTask: {
          value: taskCorrect ? 1 : 0,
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
            TUTORIAL 5
          </span>
        </div>

        <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 8 }}>
          Workspace Analysis
        </h1>
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 40,
          }}
        >
          Characterize where a manipulator can actually go — not by calculating
          one pose at a time, but by sampling thousands.
        </p>

        {/* ── Theory Section 1: Reachable vs Dexterous ─────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            1. Reachable vs. Dexterous Workspace
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            The <strong style={{ color: "#fff" }}>reachable workspace</strong>{" "}
            is every point the end-effector can reach in <em>at least one</em>{" "}
            orientation. The{" "}
            <strong style={{ color: "#fff" }}>dexterous workspace</strong> is
            the stricter subset reachable in <em>every</em> orientation. A point
            near the arm&apos;s maximum reach might be technically reachable but
            only from one specific approach angle — that point is in the
            reachable workspace but not the dexterous one.
          </p>
        </section>

        {/* ── Theory Section 2: Monte Carlo sampling ───────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            2. Why Sample Instead of Calculate?
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            For a simple 2-3 joint planar arm, you could derive the workspace
            boundary analytically with geometry. But for a general 6-DOF
            manipulator with joint limits, that becomes intractable. RoboSim
            instead uses{" "}
            <strong style={{ color: "#fff" }}>Monte Carlo sampling</strong>:
            generate thousands of random, valid joint angle combinations, run
            each through Forward Kinematics (Tutorial 3), and record where the
            end-effector lands. With enough samples, the point cloud
            approximates the true workspace shape.
          </p>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            From that point cloud, useful statistics fall out directly: maximum
            reach (farthest point from base), minimum reach, and an estimated
            enclosed volume — exactly what you&apos;ll compute yourself in the
            task below.
          </p>
        </section>

        {/* ── Theory Section 3: Design implications ────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            3. Why Workspace Shape Matters for Design
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            Two robots with identical maximum reach can have very differently
            shaped workspaces depending on link length distribution and joint
            limits — one might have a wide, flat reachable region while another
            is a narrow cone. This directly affects task suitability: a
            pick-and-place robot on a conveyor needs a wide horizontal
            workspace, while a robot inspecting a vertical assembly needs a tall
            one. You&apos;ll revisit this idea in Tutorial 10&apos;s capstone,
            where workspace shape becomes a design justification metric.
          </p>
        </section>

        {/* ── Hands-on Task ─────────────────────────────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            4. Hands-On: Generate & Interpret{" "}
            <span style={{ fontSize: 12, color: "#FBBF24", fontWeight: 600 }}>
              (30% of grade)
            </span>
          </h2>
          <TutorialWorkspaceViewer
            key={viewerResetKey}
            onTaskComplete={setTaskCorrect}
          />
        </section>

        {/* ── Quiz ──────────────────────────────────────────────────────────── */}
        <section>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 16 }}>
            Check Your Understanding
          </h2>

          <QuizQuestion
            questionId="q1"
            questionText="1. What is the reachable workspace?"
            options={[
              {
                value: "a",
                label: "Points reachable in every possible orientation",
              },
              {
                value: "b",
                label: "Every point reachable in at least one orientation",
              },
              {
                value: "c",
                label: "Only points directly in front of the robot",
              },
              { value: "d", label: "The robot's total mass distribution" },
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
            questionText="2. How does the dexterous workspace relate to the reachable workspace?"
            options={[
              { value: "a", label: "They are always identical" },
              {
                value: "b",
                label: "Dexterous is always larger than reachable",
              },
              { value: "c", label: "They are unrelated concepts" },
              {
                value: "d",
                label: "Dexterous is a stricter subset of reachable",
              },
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
            questionText="3. Why does RoboSim use Monte Carlo sampling instead of an analytical formula for workspace analysis?"
            options={[
              {
                value: "a",
                label:
                  "General manipulators with joint limits make analytical derivation intractable",
              },
              {
                value: "b",
                label: "Sampling is always more accurate than any formula",
              },
              { value: "c", label: "It's required by Three.js" },
              {
                value: "d",
                label: "Analytical methods don't exist for any robot",
              },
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
            questionText="4. What does each point in the workspace point cloud represent?"
            options={[
              { value: "a", label: "A joint torque measurement" },
              { value: "b", label: "A sensor reading" },
              {
                value: "c",
                label:
                  "The end-effector position resulting from one random valid joint configuration",
              },
              { value: "d", label: "A collision event" },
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
            questionText="5. Why might two robots with the same maximum reach still be unsuitable for the same task?"
            options={[
              {
                value: "a",
                label: "Maximum reach is the only factor that ever matters",
              },
              {
                value: "b",
                label:
                  "Their workspace shapes can differ significantly (wide vs. narrow, tall vs. flat), affecting task fit",
              },
              {
                value: "c",
                label:
                  "Robots with equal reach always have identical workspaces",
              },
              { value: "d", label: "This situation can never happen" },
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
                : taskCorrect === null
                  ? "Complete the hands-on task above first"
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
                  ? "Tutorial 6 is now unlocked."
                  : !result?.quizPassed && !result?.handsOnPassed
                    ? "You need to pass both the quiz (50%+) and the hands-on task. Review the material and try again."
                    : !result?.quizPassed
                      ? "Your hands-on task passed, but the quiz needs at least 50% correct. Review the theory above and retake."
                      : "The quiz passed, but the range you selected didn't match the generated data — regenerate and read the Max Reach value carefully."}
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
                      setTaskCorrect(null);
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
