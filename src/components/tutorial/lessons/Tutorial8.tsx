"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { startTutorial, submitTutorial } from "@/app/actions/tutorial";
import QuizQuestion from "@/components/tutorial/QuizQuestion";
import TutorialDynamicsViewer from "@/components/tutorial/TutorialDynamicsViewer";

const CORRECT_ANSWERS: Record<string, string> = {
  q1: "b",
  q2: "d",
  q3: "a",
  q4: "c",
  q5: "b",
};

export default function Tutorial8() {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [bothFound, setBothFound] = useState<boolean | null>(null);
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
    startTutorial(8);
  }, []);

  const handleSelect = (questionId: string, value: string | number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: String(value) }));
  };

  const allAnswered = Object.keys(CORRECT_ANSWERS).every((qId) => answers[qId]);
  const canSubmit = allAnswered && bothFound === true;

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      const res = await submitTutorial({
        tutorialNumber: 8,
        answers,
        correctAnswers: CORRECT_ANSWERS,
        handsOnTask: {
          value: bothFound ? 1 : 0,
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
            TUTORIAL 8
          </span>
        </div>

        <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 8 }}>
          Robot Dynamics
        </h1>
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 40,
          }}
        >
          Kinematics tells you where things go. Dynamics tells you how hard the
          motors have to work to get them there.
        </p>

        {/* ── Theory Section 1: Kinematics vs Dynamics ─────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            1. Beyond &quot;Where&quot; — Now &quot;How Hard&quot;
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            Everything through Tutorial 7 has been{" "}
            <strong style={{ color: "#fff" }}>kinematics</strong> — geometry and
            motion, with no regard for forces.{" "}
            <strong style={{ color: "#fff" }}>Dynamics</strong> asks the next
            question: given a pose (or a motion), how much{" "}
            <strong style={{ color: "#fff" }}>torque</strong> must each motor
            produce? This matters immensely for real hardware — motors have hard
            torque limits, and exceeding them either stalls the joint or damages
            it.
          </p>
        </section>

        {/* ── Theory Section 2: Gravity compensation ───────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            2. Gravity Torque: The Baseline Load
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            Even a robot standing perfectly still needs torque — just to hold
            itself up against gravity. RoboSim estimates this as{" "}
            <strong style={{ color: "#fff" }}>
              gravity compensation torque
            </strong>
            : for each joint, sum the weight of every downstream link,
            multiplied by its{" "}
            <strong style={{ color: "#fff" }}>horizontal lever arm</strong> —
            the horizontal distance from that joint&apos;s axis to each
            link&apos;s center of mass.
          </p>
          <div
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 10,
              padding: "16px 20px",
              fontFamily: "monospace",
              fontSize: 13,
              color: "#7F77DD",
              marginBottom: 12,
              overflowX: "auto",
            }}
          >
            τ<sub>i</sub> = Σ (mass<sub>j</sub> × g × horizontal_distance
            <sub>j</sub>) &nbsp;&nbsp;for all downstream links j
          </div>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            The critical insight:{" "}
            <strong style={{ color: "#fff" }}>
              only the horizontal component matters
            </strong>
            . A link hanging straight down from a joint contributes{" "}
            <em>zero</em> gravity torque to that joint — there&apos;s no lever
            arm. The same link extended straight out sideways contributes{" "}
            <em>maximum</em> torque — full lever arm.
          </p>
        </section>

        {/* ── Theory Section 3: Why the shoulder matters most ──────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            3. Why the Shoulder Joint Works Hardest
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            Look at the torque formula again: joint i&apos;s torque sums the
            weight of <em>every joint after it</em> in the chain. The base joint
            (J1) rotates about the vertical axis, so gravity barely affects it.
            But the shoulder (J2) carries the combined weight of the elbow, both
            wrists, and the tool — every link downstream — making it the joint
            that typically needs the most torque capacity in a real robot arm.
            This is exactly why real industrial arms almost always have their
            largest, most powerful motor at the shoulder, not the wrist.
          </p>
        </section>

        {/* ── Hands-on Task ─────────────────────────────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            4. Hands-On: Find Min & Max Torque Poses{" "}
            <span style={{ fontSize: 12, color: "#FBBF24", fontWeight: 600 }}>
              (30% of grade)
            </span>
          </h2>
          <TutorialDynamicsViewer
            key={viewerResetKey}
            onBothFoundChange={setBothFound}
          />
        </section>

        {/* ── Quiz ──────────────────────────────────────────────────────────── */}
        <section>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 16 }}>
            Check Your Understanding
          </h2>

          <QuizQuestion
            questionId="q1"
            questionText="1. What does 'dynamics' add on top of kinematics?"
            options={[
              { value: "a", label: "Nothing — they're the same thing" },
              {
                value: "b",
                label: "The forces/torques needed to produce motion",
              },
              { value: "c", label: "The robot's color scheme" },
              { value: "d", label: "The number of joints" },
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
            questionText="2. In the gravity torque formula, which links contribute to joint i's torque?"
            options={[
              { value: "a", label: "Only joint i's own link" },
              {
                value: "b",
                label:
                  "Every link in the entire robot, including upstream ones",
              },
              { value: "c", label: "Only the tool/end-effector" },
              {
                value: "d",
                label: "Every downstream link (joints after i in the chain)",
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
            questionText="3. What lever arm distance does gravity torque actually depend on?"
            options={[
              {
                value: "a",
                label:
                  "Only the horizontal distance from the joint axis to the link's center of mass",
              },
              {
                value: "b",
                label: "The total link length regardless of orientation",
              },
              { value: "c", label: "The vertical distance only" },
              { value: "d", label: "The robot's total height" },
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
            questionText="4. Why does a link hanging straight down from a joint contribute zero gravity torque to that joint?"
            options={[
              { value: "a", label: "It doesn't — this is false" },
              { value: "b", label: "Because the link has no mass" },
              {
                value: "c",
                label:
                  "Because there is no horizontal lever arm — the center of mass is directly below the joint axis",
              },
              {
                value: "d",
                label: "Because gravity is turned off in that configuration",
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
            questionText="5. Why does the shoulder joint typically need the most torque capacity in a real robot arm?"
            options={[
              { value: "a", label: "It doesn't — the wrist always needs more" },
              {
                value: "b",
                label:
                  "It carries the combined weight of every joint downstream (elbow, wrists, tool)",
              },
              {
                value: "c",
                label: "It's simply the biggest joint by convention",
              },
              {
                value: "d",
                label: "Torque requirements are identical for every joint",
              },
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
                : bothFound !== true
                  ? "Find both torque poses above first"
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
                  ? "Tutorial 9 is now unlocked."
                  : !result?.quizPassed && !result?.handsOnPassed
                    ? "You need to pass both the quiz (50%+) and the hands-on task. Review the material and try again."
                    : !result?.quizPassed
                      ? "Your hands-on task passed, but the quiz needs at least 50% correct. Review the theory above and retake."
                      : "The quiz passed, but you haven't found both min and max torque poses yet — try again."}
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
                      setBothFound(null);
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
