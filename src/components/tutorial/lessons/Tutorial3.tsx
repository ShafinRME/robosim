"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { startTutorial, submitTutorial } from "@/app/actions/tutorial";
import QuizQuestion from "@/components/tutorial/QuizQuestion";
import TutorialFKViewer, {
  TARGET_X,
  TARGET_Y,
  TARGET_TOLERANCE,
} from "@/components/tutorial/TutorialFKViewer";

const CORRECT_ANSWERS: Record<string, string> = {
  q1: "c",
  q2: "a",
  q3: "d",
  q4: "b",
  q5: "a",
};

export default function Tutorial3() {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [distance, setDistance] = useState<number | null>(null);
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
    startTutorial(3);
  }, []);

  const handleSelect = (questionId: string, value: string | number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: String(value) }));
  };

  const allAnswered = Object.keys(CORRECT_ANSWERS).every((qId) => answers[qId]);
  const canSubmit = allAnswered && distance !== null;

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      // handsOnTask expects a value + [min, max] range. Distance-to-target
      // doesn't map to a range the same way angle/reach did — here "pass"
      // means distance <= tolerance, so we express it as a range of
      // [0, TARGET_TOLERANCE] and submit the measured distance as the value.
      const res = await submitTutorial({
        tutorialNumber: 3,
        answers,
        correctAnswers: CORRECT_ANSWERS,
        handsOnTask: {
          value: distance ?? 999,
          min: 0,
          max: TARGET_TOLERANCE,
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
            TUTORIAL 3
          </span>
        </div>

        <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 8 }}>
          Forward Kinematics
        </h1>
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 40,
          }}
        >
          Compute where the end-effector ends up, given only the joint angles —
          by chaining the transforms you learned in Tutorial 1 using the DH
          parameters from Tutorial 2.
        </p>

        {/* ── Theory Section 1: The FK Problem ─────────────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            1. What Forward Kinematics Solves
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            <strong style={{ color: "#fff" }}>Forward Kinematics (FK)</strong>{" "}
            answers a simple question:{" "}
            <em>given the joint angles, where is the end-effector?</em> This is
            the &quot;easy direction&quot; — unlike Inverse Kinematics (Tutorial
            4), FK always has exactly one answer, computed directly by chaining
            transformation matrices. No solving, no iteration — just matrix
            multiplication.
          </p>
        </section>

        {/* ── Theory Section 2: Chaining the Transforms ────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            2. Chaining Transforms: From DH Table to Pose
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            Each joint&apos;s DH parameters (a, α, d, θ) define one 4×4
            homogeneous transform T<sub>i</sub> (recall Tutorial 1, Section 3).
            The end-effector&apos;s pose relative to the base is simply the
            product of every joint&apos;s transform, in order:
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
            T<sub>end-effector</sub> = T<sub>1</sub> · T<sub>2</sub> ··· T
            <sub>n</sub>
          </div>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            Each T<sub>i</sub> uses that joint&apos;s fixed a, α, d values plus
            its <em>current</em> θ (or d, for prismatic joints). Multiply them
            all together, and the final matrix&apos;s position column tells you
            exactly where the end-effector is — this is precisely what
            RoboSim&apos;s <code>computeFK()</code> does every time you move a
            slider.
          </p>
        </section>

        {/* ── Theory Section 3: Worked Example ─────────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            3. Worked Example: 2-Link Planar Arm
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            For a simple planar arm (α = d = 0 for every joint, like the one
            below), the FK formula simplifies to basic trigonometry. With two
            links of length a₁ and a₂, and joint angles θ₁, θ₂:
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
            x = a₁cos(θ₁) + a₂cos(θ₁+θ₂)
            <br />y = a₁sin(θ₁) + a₂sin(θ₁+θ₂)
          </div>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            Notice θ₂ is added to θ₁ inside the second term — this is the
            chaining in action: joint 2&apos;s angle is measured relative to
            joint 1&apos;s already-rotated frame, not the fixed world frame.
            This is exactly why moving an earlier joint moves everything after
            it (as you saw in Tutorial 1).
          </p>
        </section>

        {/* ── Hands-on Task ─────────────────────────────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            4. Hands-On: Reach the Target{" "}
            <span style={{ fontSize: 12, color: "#FBBF24", fontWeight: 600 }}>
              (30% of grade)
            </span>
          </h2>
          <TutorialFKViewer onDistanceChange={setDistance} />
        </section>

        {/* ── Quiz ──────────────────────────────────────────────────────────── */}
        <section>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 16 }}>
            Check Your Understanding
          </h2>

          <QuizQuestion
            questionId="q1"
            questionText="1. What question does Forward Kinematics answer?"
            options={[
              {
                value: "a",
                label: "What joint angles are needed to reach a target?",
              },
              { value: "b", label: "How fast is the robot moving?" },
              {
                value: "c",
                label: "Given the joint angles, where is the end-effector?",
              },
              { value: "d", label: "How much torque does each joint need?" },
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
            questionText="2. How is the end-effector's total transform computed from individual joint transforms?"
            options={[
              {
                value: "a",
                label:
                  "By multiplying all joint transform matrices together in order",
              },
              { value: "b", label: "By adding all joint angles together" },
              { value: "c", label: "By averaging all the DH parameters" },
              {
                value: "d",
                label: "It can't be computed directly — only measured",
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
            questionText="3. Does Forward Kinematics ever have more than one valid answer for a given set of joint angles?"
            options={[
              { value: "a", label: "Yes, always multiple solutions" },
              { value: "b", label: "Only for robots with 6+ joints" },
              { value: "c", label: "Only near singularities" },
              { value: "d", label: "No — FK always has exactly one answer" },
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
            questionText="4. In the 2-link planar FK formula, why is θ₂ added to θ₁ inside the second cosine/sine term?"
            options={[
              {
                value: "a",
                label: "It's a typo — they should be separate terms",
              },
              {
                value: "b",
                label:
                  "Because joint 2's angle is measured relative to joint 1's already-rotated frame",
              },
              { value: "c", label: "To make the units match" },
              { value: "d", label: "Because a₂ is always smaller than a₁" },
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
            questionText="5. Which RoboSim function performs the actual FK computation when you move a joint slider?"
            options={[
              { value: "a", label: "computeFK()" },
              { value: "b", label: "updateDHParam()" },
              { value: "c", label: "resetToFactory()" },
              { value: "d", label: "buildDHRobotArm()" },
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
                : distance === null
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
                  ? "Tutorial 4 is now unlocked."
                  : !result?.quizPassed && !result?.handsOnPassed
                    ? "You need to pass both the quiz (50%+) and the hands-on task. Review the material and try again."
                    : !result?.quizPassed
                      ? "Your hands-on task passed, but the quiz needs at least 50% correct. Review the theory above and retake."
                      : `The quiz passed, but the end-effector didn't reach the target — get within ${TARGET_TOLERANCE}m of (${TARGET_X}, ${TARGET_Y}).`}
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
