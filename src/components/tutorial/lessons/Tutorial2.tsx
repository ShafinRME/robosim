"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { startTutorial, submitTutorial } from "@/app/actions/tutorial";
import QuizQuestion from "@/components/tutorial/QuizQuestion";
import TutorialDHViewer, {
  TARGET_REACH_MIN,
  TARGET_REACH_MAX,
} from "@/components/tutorial/TutorialDHViewer";

const CORRECT_ANSWERS: Record<string, string> = {
  q1: "b",
  q2: "d",
  q3: "a",
  q4: "c",
  q5: "b",
};

export default function Tutorial2() {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [totalReach, setTotalReach] = useState<number | null>(null);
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
    startTutorial(2);
  }, []);

  const handleSelect = (questionId: string, value: string | number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: String(value) }));
  };

  const allAnswered = Object.keys(CORRECT_ANSWERS).every((qId) => answers[qId]);
  const canSubmit = allAnswered && totalReach !== null;

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      const res = await submitTutorial({
        tutorialNumber: 2,
        answers,
        correctAnswers: CORRECT_ANSWERS,
        handsOnTask: {
          value: totalReach ?? 0,
          min: TARGET_REACH_MIN,
          max: TARGET_REACH_MAX,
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
            TUTORIAL 2
          </span>
        </div>

        <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 8 }}>
          Denavit-Hartenberg Parameters
        </h1>
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 40,
          }}
        >
          The standard convention for describing any serial-link
          manipulator`&apos;`s geometry with just 4 numbers per joint.
        </p>

        {/* ── Theory Section 1: Why DH Parameters ──────────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            1. Why Do We Need a Standard Convention?
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            In Tutorial 1, you saw that every joint has its own frame, and
            frames chain together via 4×4 transformation matrices. But{" "}
            <em>how</em> do we systematically describe an arbitrary
            robot`&apos;`s geometry so any two engineers building the same robot
            end up with the same math? The{" "}
            <strong style={{ color: "#fff" }}>
              Denavit-Hartenberg (DH) convention
            </strong>{" "}
            solves this: instead of describing a robot with 6 numbers per joint
            (3 for position, 3 for orientation), it uses a clever frame
            assignment rule that needs only{" "}
            <strong style={{ color: "#fff" }}>4 parameters per joint</strong>.
          </p>
        </section>

        {/* ── Theory Section 2: The Four Parameters ────────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            2. The Four Parameters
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
                symbol: "a",
                name: "Link Length",
                desc: "Distance along the X-axis from one joint's Z-axis to the next. This is what makes a link 'long' or 'short' — you'll edit this directly in the hands-on task below.",
                color: "#7F77DD",
              },
              {
                symbol: "α (alpha)",
                name: "Link Twist",
                desc: "Angle between two consecutive joints' Z-axes, measured about the X-axis. This is what makes a robot 3D instead of flat (e.g. UR5's shoulder-to-wrist twist).",
                color: "#378ADD",
              },
              {
                symbol: "d",
                name: "Joint Offset",
                desc: "Distance along the Z-axis between links. For a prismatic (sliding) joint, this is the variable — it's what changes as the joint moves.",
                color: "#1D9E75",
              },
              {
                symbol: "θ (theta)",
                name: "Joint Angle",
                desc: "Rotation about the Z-axis. For a revolute (rotating) joint, this is the variable — it's what changes as the joint moves, and it's exactly the angle you control with the joint sliders.",
                color: "#D85A30",
              },
            ].map((p) => (
              <div
                key={p.symbol}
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
                  {p.symbol} — {p.name}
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
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            For a <strong style={{ color: "#fff" }}>revolute</strong> joint (the
            most common type), a, α, and d are fixed by the robot`&apos;`s
            physical geometry — only θ changes as the robot moves. This is
            exactly why RoboSim&apos;s joint sliders control θ, not a or d.
          </p>
        </section>

        {/* ── Theory Section 3: DH Table Example ───────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            3. Reading a DH Table
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            A full robot is described by one row per joint. Here&apos;s the
            3-DOF planar arm you&apos;ll use in the hands-on task below — notice
            α = 0 and d = 0 for every joint, because a planar arm never twists
            out of its plane or offsets along Z:
          </p>
          <div
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 10,
              padding: "16px 20px",
              fontFamily: "monospace",
              fontSize: 12,
              color: "#7F77DD",
              overflowX: "auto",
            }}
          >
            Joint&nbsp;&nbsp;a(m)&nbsp;&nbsp;&nbsp;α(rad)&nbsp;&nbsp;d(m)&nbsp;&nbsp;θ(var)
            <br />
            1&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;1.5&nbsp;&nbsp;&nbsp;&nbsp;0&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;0&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;θ₁
            <br />
            2&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;1.2&nbsp;&nbsp;&nbsp;&nbsp;0&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;0&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;θ₂
            <br />
            3&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;0.9&nbsp;&nbsp;&nbsp;&nbsp;0&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;0&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;θ₃
          </div>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginTop: 12,
            }}
          >
            With every θ = 0 (arm fully extended along X), the total reach is
            simply the sum of the link lengths: a₁ + a₂ + a₃ = 1.5 + 1.2 + 0.9 ={" "}
            <strong style={{ color: "#fff" }}>3.6m</strong>. You&apos;ll use
            this exact relationship in the task below.
          </p>
        </section>

        {/* ── Hands-on Task ─────────────────────────────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            4. Hands-On: Edit a DH Parameter{" "}
            <span style={{ fontSize: 12, color: "#FBBF24", fontWeight: 600 }}>
              (30% of grade)
            </span>
          </h2>
          <TutorialDHViewer onReachChange={setTotalReach} />
        </section>

        {/* ── Quiz ──────────────────────────────────────────────────────────── */}
        <section>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 16 }}>
            Check Your Understanding
          </h2>

          <QuizQuestion
            questionId="q1"
            questionText="1. How many parameters does the DH convention use to describe each joint?"
            options={[
              {
                value: "a",
                label: "6 — three for position, three for orientation",
              },
              { value: "b", label: "4 — a, α, d, θ" },
              { value: "c", label: "2 — just angle and length" },
              { value: "d", label: "8 — one per element of a rotation matrix" },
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
            questionText="2. For a standard revolute joint, which DH parameter changes as the robot moves?"
            options={[
              { value: "a", label: "a (link length)" },
              { value: "b", label: "α (link twist)" },
              { value: "c", label: "d (joint offset)" },
              { value: "d", label: "θ (joint angle)" },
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
            questionText="3. What does the parameter 'a' (link length) physically represent?"
            options={[
              {
                value: "a",
                label:
                  "The distance along the X-axis from one joint's Z-axis to the next",
              },
              { value: "b", label: "The robot's total mass" },
              { value: "c", label: "The rotation angle about Z" },
              { value: "d", label: "The number of joints in the chain" },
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
            questionText="4. Why does a fully planar 3-DOF arm have α = 0 for every joint?"
            options={[
              { value: "a", label: "Because all its joints are prismatic" },
              {
                value: "b",
                label: "Because it has exactly 3 degrees of freedom",
              },
              {
                value: "c",
                label:
                  "Because it never twists out of its plane — α controls out-of-plane rotation",
              },
              {
                value: "d",
                label: "α is always 0 for every robot, regardless of shape",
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
            questionText="5. For the 3-joint planar arm with a₁=1.5m, a₂=1.2m, a₃=0.9m and all θ=0, what is the total reach?"
            options={[
              { value: "a", label: "1.5m" },
              { value: "b", label: "3.6m" },
              { value: "c", label: "0.9m" },
              { value: "d", label: "5.1m" },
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
                : totalReach === null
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
                  ? "Tutorial 3 is now unlocked."
                  : !result?.quizPassed && !result?.handsOnPassed
                    ? "You need to pass both the quiz (50%+) and the hands-on task. Review the material and try again."
                    : !result?.quizPassed
                      ? "Your hands-on task passed, but the quiz needs at least 50% correct. Review the theory above and retake."
                      : "The quiz passed, but the hands-on task wasn't completed correctly — set Joint 2's link length so total reach is about 3.9m."}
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
