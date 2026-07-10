"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { startTutorial, submitTutorial } from "@/app/actions/tutorial";
import QuizQuestion from "@/components/tutorial/QuizQuestion";
import TutorialSingularityViewer from "@/components/tutorial/TutorialSingularityViewer";

const CORRECT_ANSWERS: Record<string, string> = {
  q1: "c",
  q2: "a",
  q3: "d",
  q4: "b",
  q5: "c",
};

export default function Tutorial6() {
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
    startTutorial(6);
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
        tutorialNumber: 6,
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
            TUTORIAL 6
          </span>
        </div>

        <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 8 }}>
          Singularities & Manipulability
        </h1>
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 40,
          }}
        >
          Configurations where the robot loses degrees of freedom — and how to
          detect them before they cause a controller to fail.
        </p>

        {/* ── Theory Section 1: What is a Singularity ──────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            1. When the Jacobian Loses Rank
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            Recall from Tutorial 4 that the Jacobian J relates joint velocities
            to end-effector velocity: Δx = J·Δθ. Normally, J is invertible — any
            small end-effector motion can be achieved by some combination of
            joint motions. A{" "}
            <strong style={{ color: "#fff" }}>singularity</strong> occurs when J
            becomes <strong style={{ color: "#fff" }}>rank-deficient</strong> —
            at that exact configuration, some directions of end-effector motion
            become <em>impossible</em> to achieve, no matter how the joints
            move. Physically, this happens when two or more joint axes become
            aligned, collapsing what should be independent degrees of freedom
            into one.
          </p>
        </section>

        {/* ── Theory Section 2: The two singularity types ──────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            2. Two Singularities in a 6-DOF Arm
          </h2>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
              marginBottom: 12,
            }}
          >
            <div
              style={{
                background: "rgba(251,191,36,0.06)",
                border: "1px solid rgba(251,191,36,0.2)",
                borderRadius: 10,
                padding: "14px 16px",
              }}
            >
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: "#FBBF24",
                  marginBottom: 4,
                }}
              >
                Wrist Singularity (J5 ≈ 0°)
              </div>
              <div
                style={{
                  fontSize: 13,
                  lineHeight: 1.6,
                  color: "rgba(255,255,255,0.6)",
                }}
              >
                Occurs when the rotation axes of joints 4 and 6 become collinear
                — this happens when J5 (the joint between them) rotates to near
                zero. At this pose, joints 4 and 6 effectively do the same
                thing, losing one independent rotational degree of freedom at
                the wrist.
              </div>
            </div>
            <div
              style={{
                background: "rgba(239,68,68,0.06)",
                border: "1px solid rgba(239,68,68,0.2)",
                borderRadius: 10,
                padding: "14px 16px",
              }}
            >
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: "#EF4444",
                  marginBottom: 4,
                }}
              >
                Elbow Singularity (J3 ≈ 0° or 180°)
              </div>
              <div
                style={{
                  fontSize: 13,
                  lineHeight: 1.6,
                  color: "rgba(255,255,255,0.6)",
                }}
              >
                Occurs when the arm is fully extended (elbow straight, J3≈0°) or
                fully folded back (J3≈180°). Geometrically, the end-effector is
                at the boundary of the reachable workspace — it can no longer
                move radially outward (or inward), only tangentially.
              </div>
            </div>
          </div>
        </section>

        {/* ── Theory Section 3: Manipulability index ───────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            3. Quantifying Dexterity: The Manipulability Index
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            Rather than a binary &quot;singular / not singular,&quot; RoboSim
            computes a continuous{" "}
            <strong style={{ color: "#fff" }}>manipulability index</strong> (the
            Yoshikawa measure), based on how close to rank-deficient the
            Jacobian currently is. A value near{" "}
            <strong style={{ color: "#fff" }}>1.0</strong> means excellent
            dexterity in all directions; a value approaching{" "}
            <strong style={{ color: "#fff" }}>0</strong> means the arm is at or
            near a singularity. This lets a controller anticipate trouble before
            actually hitting a true singularity — exactly what the WARNING
            (amber) vs. SINGULAR (red) status you&apos;ll see in the task below
            represents.
          </p>
        </section>

        {/* ── Hands-on Task ─────────────────────────────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            4. Hands-On: Find Both Singularities{" "}
            <span style={{ fontSize: 12, color: "#FBBF24", fontWeight: 600 }}>
              (30% of grade)
            </span>
          </h2>
          <TutorialSingularityViewer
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
            questionText="1. What does it mean for the Jacobian to be 'rank-deficient' at a singularity?"
            options={[
              { value: "a", label: "The robot has run out of battery" },
              { value: "b", label: "All joint angles are exactly zero" },
              {
                value: "c",
                label:
                  "Some directions of end-effector motion become impossible regardless of joint motion",
              },
              { value: "d", label: "The robot has exceeded its maximum reach" },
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
            questionText="2. Physically, what causes a singularity to occur?"
            options={[
              {
                value: "a",
                label:
                  "Two or more joint rotation axes become aligned/collinear",
              },
              { value: "b", label: "The robot's color changes" },
              { value: "c", label: "A collision with the ground plane" },
              {
                value: "d",
                label: "The end-effector orientation is exactly (0,0,0)",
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
            questionText="3. What triggers RoboSim's wrist singularity detection?"
            options={[
              { value: "a", label: "J1 (base) rotating to 180°" },
              { value: "b", label: "The end-effector reaching maximum height" },
              { value: "c", label: "Any joint moving at all" },
              { value: "d", label: "J5 rotating to approximately 0°" },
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
            questionText="4. Why does an elbow singularity happen when the arm is fully extended?"
            options={[
              {
                value: "a",
                label:
                  "It doesn't — elbow singularities only happen when folded",
              },
              {
                value: "b",
                label:
                  "The end-effector is at the workspace boundary and can no longer move further outward",
              },
              { value: "c", label: "The motor overheats at that angle" },
              { value: "d", label: "The DH table becomes invalid" },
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
            questionText="5. What does a manipulability index near 0 indicate?"
            options={[
              {
                value: "a",
                label: "The robot has excellent dexterity in all directions",
              },
              { value: "b", label: "The robot is powered off" },
              {
                value: "c",
                label: "The arm is at or very near a singular configuration",
              },
              {
                value: "d",
                label: "The robot has reached its maximum payload",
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
                  ? "Find both singularities above first"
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
                  ? "Tutorial 7 is now unlocked."
                  : !result?.quizPassed && !result?.handsOnPassed
                    ? "You need to pass both the quiz (50%+) and the hands-on task. Review the material and try again."
                    : !result?.quizPassed
                      ? "Your hands-on task passed, but the quiz needs at least 50% correct. Review the theory above and retake."
                      : "The quiz passed, but you haven't found both singularity types yet — try again."}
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
