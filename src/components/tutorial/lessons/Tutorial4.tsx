"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { startTutorial, submitTutorial } from "@/app/actions/tutorial";
import QuizQuestion from "@/components/tutorial/QuizQuestion";
import TutorialIKViewer from "@/components/tutorial/TutorialIKViewer";

const CORRECT_ANSWERS: Record<string, string> = {
  q1: "a",
  q2: "c",
  q3: "b",
  q4: "d",
  q5: "c",
};

export default function Tutorial4() {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [ikSolved, setIkSolved] = useState<boolean | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<{
    score: number;
    passed: boolean;
    quizPassed: boolean;
    handsOnPassed: boolean;
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    startTutorial(4);
  }, []);

  const handleSelect = (questionId: string, value: string | number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: String(value) }));
  };

  const allAnswered = Object.keys(CORRECT_ANSWERS).every((qId) => answers[qId]);
  const canSubmit = allAnswered && ikSolved !== null;

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      const res = await submitTutorial({
        tutorialNumber: 4,
        answers,
        correctAnswers: CORRECT_ANSWERS,
        handsOnTask: {
          value: ikSolved ? 1 : 0,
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
            TUTORIAL 4
          </span>
        </div>

        <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 8 }}>
          Inverse Kinematics
        </h1>
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 40,
          }}
        >
          The hard direction: given where you want the end-effector, find the
          joint angles that get it there.
        </p>

        {/* ── Theory Section 1: FK vs IK ────────────────────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            1. Why IK Is Harder Than FK
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            In Tutorial 3, Forward Kinematics always gave exactly{" "}
            <strong style={{ color: "#fff" }}>one</strong> answer — plug in
            joint angles, get a pose. Inverse Kinematics runs the other
            direction: given a target pose, find joint angles that reach it.
            This is fundamentally harder for three reasons:
          </p>
          <ul
            style={{
              fontSize: 14,
              lineHeight: 2,
              color: "rgba(255,255,255,0.7)",
              paddingLeft: 20,
            }}
          >
            <li>
              <strong style={{ color: "#fff" }}>No closed-form solution</strong>{" "}
              exists for most manipulators with 6+ DOF
            </li>
            <li>
              A reachable target can have{" "}
              <strong style={{ color: "#fff" }}>
                multiple valid solutions
              </strong>{" "}
              (elbow-up vs. elbow-down, for example)
            </li>
            <li>
              Many targets are simply{" "}
              <strong style={{ color: "#fff" }}>unreachable</strong> — outside
              the arm&apos;s workspace entirely (recall Tutorial 3&apos;s
              workspace concept)
            </li>
          </ul>
        </section>

        {/* ── Theory Section 2: Jacobian-based solving ─────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            2. Solving Iteratively: The Jacobian
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            RoboSim solves IK numerically using a{" "}
            <strong style={{ color: "#fff" }}>damped least-squares</strong>{" "}
            approach built on the{" "}
            <strong style={{ color: "#fff" }}>Jacobian matrix J</strong>. The
            Jacobian relates small changes in joint angles to small changes in
            end-effector position/orientation:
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
            Δx = J · Δθ
          </div>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            The solver starts from the current joint angles, computes the error
            between the current pose and the target, uses J to figure out which
            direction to nudge each joint to reduce that error, and repeats —
            usually converging within a few dozen iterations. If the target is
            unreachable, the error stops shrinking and the solver reports
            failure rather than looping forever.
          </p>
        </section>

        {/* ── Theory Section 3: Reachability ───────────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            3. Reachability Isn&apos;t Optional
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            A critical, often-overlooked lesson: IK convergence must always be{" "}
            <strong style={{ color: "#fff" }}>checked</strong>, never assumed. A
            well-designed robot controller checks a success flag after every
            solve attempt — exactly like RoboSim&apos;s{" "}
            <code>ikState.isSolved</code> vs. <code>ikState.hasFailed</code>{" "}
            you&apos;ll see in the task below. Silently trusting an unconverged
            solution and commanding the robot to move anyway is a real source of
            dangerous behavior in physical robotics.
          </p>
        </section>

        {/* ── Hands-on Task ─────────────────────────────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            4. Hands-On: Solve for a Target{" "}
            <span style={{ fontSize: 12, color: "#FBBF24", fontWeight: 600 }}>
              (30% of grade)
            </span>
          </h2>
          <TutorialIKViewer onSolvedChange={setIkSolved} />
        </section>

        {/* ── Quiz ──────────────────────────────────────────────────────────── */}
        <section>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 16 }}>
            Check Your Understanding
          </h2>

          <QuizQuestion
            questionId="q1"
            questionText="1. What does Inverse Kinematics solve for?"
            options={[
              {
                value: "a",
                label: "Joint angles that reach a given target pose",
              },
              { value: "b", label: "The end-effector pose given joint angles" },
              { value: "c", label: "The robot's total mass" },
              { value: "d", label: "The number of joints needed" },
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
            questionText="2. Why doesn't a closed-form (direct formula) solution exist for most 6+ DOF manipulators?"
            options={[
              { value: "a", label: "Because computers are too slow" },
              {
                value: "b",
                label: "Because DH parameters are randomly assigned",
              },
              {
                value: "c",
                label:
                  "The equations become too complex/nonlinear to solve algebraically for general geometries",
              },
              {
                value: "d",
                label:
                  "Because it's actually always possible, RoboSim just doesn't use it",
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
            questionText="3. What does the Jacobian matrix relate?"
            options={[
              { value: "a", label: "Joint torques to link mass" },
              {
                value: "b",
                label:
                  "Small changes in joint angles to small changes in end-effector pose",
              },
              { value: "c", label: "Sensor noise to encoder resolution" },
              { value: "d", label: "Link length to workspace volume" },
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
            questionText="4. What should happen when an IK solver fails to converge on a target?"
            options={[
              {
                value: "a",
                label: "Command the robot to move to the closest guess anyway",
              },
              { value: "b", label: "Ignore it — it will probably still work" },
              { value: "c", label: "Restart the entire application" },
              {
                value: "d",
                label:
                  "Report failure and avoid commanding motion based on an unconverged solution",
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
            questionText="5. Why might a target inside the arm's maximum reach distance still be unreachable?"
            options={[
              {
                value: "a",
                label:
                  "Distance is the only factor — if it's within reach, it's always reachable",
              },
              { value: "b", label: "RoboSim has a software bug" },
              {
                value: "c",
                label:
                  "Orientation constraints or joint limits can make a position-only-reachable point unreachable for the full pose",
              },
              {
                value: "d",
                label: "The target must be an integer number of meters",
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
                : ikSolved === null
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
                  ? "Tutorial 5 is now unlocked."
                  : !result?.quizPassed && !result?.handsOnPassed
                    ? "You need to pass both the quiz (50%+) and the hands-on task. Review the material and try again."
                    : !result?.quizPassed
                      ? "Your hands-on task passed, but the quiz needs at least 50% correct. Review the theory above and retake."
                      : "The quiz passed, but the IK solve didn't converge successfully — adjust the target and try again."}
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
