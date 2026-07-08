"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { startTutorial, submitTutorial } from "@/app/actions/tutorial";
import QuizQuestion from "@/components/tutorial/QuizQuestion";
import TutorialRobotViewer, {
  TARGET_MIN,
  TARGET_MAX,
} from "@/components/tutorial/TutorialRobotViewer";

// Grading key lives here, next to the questions it grades — kept out of
// QuizQuestion (presentational only) and out of the server action (which
// only knows how to compare whatever key/answer pairs it's given).
const CORRECT_ANSWERS: Record<string, string> = {
  q1: "b",
  q2: "c",
  q3: "a",
  q4: "d",
  q5: "b",
};

export default function Tutorial1() {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [baseAngle, setBaseAngle] = useState<number | null>(null);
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
    startTutorial(1);
  }, []);

  const handleSelect = (questionId: string, value: string | number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: String(value) }));
  };

  const allAnswered = Object.keys(CORRECT_ANSWERS).every((qId) => answers[qId]);
  // Require the slider to have been touched at least once before allowing
  // submission — otherwise a user could submit with baseAngle at its
  // default (0°) and simply fail the hands-on portion silently without
  // realizing they skipped it.
  const canSubmit = allAnswered && baseAngle !== null;

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      const res = await submitTutorial({
        tutorialNumber: 1,
        answers,
        correctAnswers: CORRECT_ANSWERS,
        handsOnTask: {
          value: baseAngle ?? 0,
          min: TARGET_MIN,
          max: TARGET_MAX,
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
        {/* Header */}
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
            TUTORIAL 1
          </span>
        </div>

        <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 8 }}>
          Coordinate Frames & Rigid Body Transformations
        </h1>
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 40,
          }}
        >
          The foundation every later tutorial builds on — how position and
          orientation are represented and composed.
        </p>

        {/* ── Theory Section 1: Coordinate Frames ──────────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            1. What is a Coordinate Frame?
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            Every point in 3D space needs a reference to be meaningful. A{" "}
            <strong style={{ color: "#fff" }}>coordinate frame</strong> defines
            that reference: an origin point plus three orthogonal axes (X, Y,
            Z). In RoboSim, you&apos;ll work with several frames at once:
          </p>
          <ul
            style={{
              fontSize: 14,
              lineHeight: 2,
              color: "rgba(255,255,255,0.7)",
              paddingLeft: 20,
              marginBottom: 12,
            }}
          >
            <li>
              <strong style={{ color: "#7F77DD" }}>World frame</strong> — the
              fixed global reference everything else is measured against
            </li>
            <li>
              <strong style={{ color: "#378ADD" }}>Base frame</strong> — fixed
              to the robot&apos;s base, usually coincides with the world frame
              at the robot&apos;s mounting point
            </li>
            <li>
              <strong style={{ color: "#1D9E75" }}>Joint frames</strong> — one
              per joint, moves as the joint rotates or translates
            </li>
            <li>
              <strong style={{ color: "#D85A30" }}>End-effector frame</strong> —
              attached to the tool/gripper at the end of the chain
            </li>
          </ul>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            When you move a joint slider in the simulator, you&apos;re rotating
            that joint&apos;s frame relative to the one before it — and every
            frame after it in the chain moves along with it.
          </p>
        </section>

        {/* ── Theory Section 2: Rotation Matrices ──────────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            2. Describing Orientation: Rotation Matrices
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            A frame&apos;s orientation relative to another is captured by a{" "}
            <strong style={{ color: "#fff" }}>3×3 rotation matrix</strong>, R.
            Its columns are the unit vectors of the rotated frame&apos;s axes,
            expressed in the reference frame&apos;s coordinates. This matrix
            lives in a set mathematicians call{" "}
            <strong style={{ color: "#fff" }}>SO(3)</strong> — the group of
            valid 3D rotations.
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
            R<sub>z</sub>(θ) = [ cos θ&nbsp;&nbsp;-sin θ&nbsp;&nbsp;0 ]<br />
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;[ sin θ&nbsp;&nbsp;&nbsp;cos
            θ&nbsp;&nbsp;&nbsp;0 ]<br />
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;[
            0&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;0&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;1
            ]
          </div>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            This is the rotation matrix for a rotation of θ about the Z axis —
            exactly what happens when you rotate RoboSim&apos;s base joint. Two
            key properties: R is{" "}
            <strong style={{ color: "#fff" }}>orthogonal</strong> (R<sup>T</sup>
            R = I) and has{" "}
            <strong style={{ color: "#fff" }}>determinant +1</strong> — these
            guarantee it preserves lengths and angles (it&apos;s a rigid
            rotation, not a scale or reflection).
          </p>
        </section>

        {/* ── Theory Section 3: Homogeneous Transforms ─────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            3. Combining Position + Orientation: Homogeneous Transforms
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            A rotation matrix alone doesn&apos;t capture translation. To
            represent a frame&apos;s full pose — position{" "}
            <strong style={{ color: "#fff" }}>and</strong> orientation — in one
            object, we use a{" "}
            <strong style={{ color: "#fff" }}>
              4×4 homogeneous transformation matrix
            </strong>{" "}
            T, combining R (3×3) and a position vector p (3×1):
          </p>
          <div
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 10,
              padding: "16px 20px",
              fontFamily: "monospace",
              fontSize: 13,
              color: "#1D9E75",
              marginBottom: 12,
              overflowX: "auto",
            }}
          >
            T = [
            R&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;p
            ]<br />
            &nbsp;&nbsp;&nbsp;&nbsp;[
            0&nbsp;&nbsp;0&nbsp;&nbsp;0&nbsp;&nbsp;&nbsp;&nbsp;1 ]
          </div>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            This is exactly the 4×4 matrix RoboSim computes at every joint
            during Forward Kinematics (Tutorial 3). Chaining transforms together
            — T<sub>1</sub> · T<sub>2</sub> · T<sub>3</sub> ··· — lets you
            compose a full chain of joints into one final end-effector pose,
            which is the core idea behind the entire simulator.
          </p>
        </section>

        {/* ── Hands-on Task ─────────────────────────────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            4. Hands-On: Explore Frames Live{" "}
            <span style={{ fontSize: 12, color: "#FBBF24", fontWeight: 600 }}>
              (30% of grade)
            </span>
          </h2>
          <TutorialRobotViewer onAngleChange={setBaseAngle} />
        </section>

        {/* ── Quiz ──────────────────────────────────────────────────────────── */}
        <section>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 16 }}>
            Check Your Understanding
          </h2>

          <QuizQuestion
            questionId="q1"
            questionText="1. What does a coordinate frame consist of?"
            options={[
              { value: "a", label: "Just three axes, no origin needed" },
              {
                value: "b",
                label: "An origin point plus three orthogonal axes",
              },
              { value: "c", label: "Only an origin point" },
              { value: "d", label: "A single position vector" },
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
            questionText="2. In RoboSim, what happens to the end-effector frame when you rotate a joint earlier in the chain?"
            options={[
              { value: "a", label: "Nothing — each frame is independent" },
              { value: "b", label: "Only the base frame moves" },
              {
                value: "c",
                label:
                  "It moves too, since every frame after it in the chain inherits the transform",
              },
              { value: "d", label: "Only the world frame updates" },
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
            questionText="3. Which property is guaranteed by a valid SO(3) rotation matrix R?"
            options={[
              {
                value: "a",
                label: "R is orthogonal (RᵀR = I) with determinant +1",
              },
              { value: "b", label: "R can scale vectors up or down" },
              { value: "c", label: "R has determinant -1" },
              { value: "d", label: "R is not invertible" },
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
            questionText="4. Why do we use a 4×4 homogeneous transform instead of just a 3×3 rotation matrix?"
            options={[
              {
                value: "a",
                label: "It's required by JavaScript's Three.js library",
              },
              { value: "b", label: "It makes the matrix invertible" },
              { value: "c", label: "It reduces computation time" },
              {
                value: "d",
                label:
                  "A 3×3 rotation matrix alone can't represent translation — the 4×4 form combines rotation and position in one matrix",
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
            questionText="5. What does chaining transforms as T₁·T₂·T₃ represent physically in a robot arm?"
            options={[
              { value: "a", label: "Three separate, unrelated robots" },
              {
                value: "b",
                label:
                  "Composing each joint's local transform into one final end-effector pose relative to the base",
              },
              { value: "c", label: "The robot's joint velocities" },
              { value: "d", label: "The robot's total mass distribution" },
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
                : baseAngle === null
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
                  ? "Tutorial 2 is now unlocked."
                  : !result?.quizPassed && !result?.handsOnPassed
                    ? "You need to pass both the quiz (50%+) and the hands-on task. Review the material and try again."
                    : !result?.quizPassed
                      ? "Your hands-on task passed, but the quiz needs at least 50% correct. Review the theory above and retake."
                      : "The quiz passed, but the hands-on task wasn't completed correctly — rotate the base joint to 80\u201390\u00b0 this time."}
              </p>
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  justifyContent: "center",
                }}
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
