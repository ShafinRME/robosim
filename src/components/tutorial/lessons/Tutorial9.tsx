"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { startTutorial, submitTutorial } from "@/app/actions/tutorial";
import QuizQuestion from "@/components/tutorial/QuizQuestion";
import TutorialSensorViewer from "@/components/tutorial/TutorialSensorViewer";

const CORRECT_ANSWERS: Record<string, string> = {
  q1: "c",
  q2: "a",
  q3: "d",
  q4: "b",
  q5: "c",
};

export default function Tutorial9() {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [bothComplete, setBothComplete] = useState<boolean | null>(null);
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
    startTutorial(9);
  }, []);

  const handleSelect = (questionId: string, value: string | number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: String(value) }));
  };

  const allAnswered = Object.keys(CORRECT_ANSWERS).every((qId) => answers[qId]);
  const canSubmit = allAnswered && bothComplete === true;

  const handleSubmit = () => {
    setError(null);
    startTransition(async () => {
      const res = await submitTutorial({
        tutorialNumber: 9,
        answers,
        correctAnswers: CORRECT_ANSWERS,
        handsOnTask: {
          value: bothComplete ? 1 : 0,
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
            TUTORIAL 9
          </span>
        </div>

        <h1 style={{ fontSize: 30, fontWeight: 800, marginBottom: 8 }}>
          Sensors & Feedback
        </h1>
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 40,
          }}
        >
          Every tutorial so far assumed the robot knows its own state perfectly.
          Real hardware doesn&apos;t have that luxury.
        </p>

        {/* ── Theory Section 1: Why sensors matter ─────────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            1. Closing the Loop
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            Every prior tutorial computed things from <em>commanded</em> joint
            angles — perfect, noise-free numbers a simulator can assume but real
            hardware can&apos;t. A physical robot needs{" "}
            <strong style={{ color: "#fff" }}>sensors</strong> to measure its
            actual state and close the loop between what it
            <em>commanded</em> and what actually <em>happened</em>. RoboSim
            simulates three: proximity, force/torque, and joint encoders.
          </p>
        </section>

        {/* ── Theory Section 2: Encoder quantization ───────────────────────── */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            2. Encoders and Quantization Error
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
              marginBottom: 12,
            }}
          >
            A joint encoder doesn&apos;t report angle directly — it reports a{" "}
            <strong style={{ color: "#fff" }}>discrete count</strong> out of 2ᴺ
            possible values, where N is the resolution in bits. A 12-bit encoder
            has 4096 counts across its range; a 5-bit encoder has only 32. The
            true continuous angle gets rounded to the nearest count, then
            reconstructed back to an angle — and that round-trip introduces{" "}
            <strong style={{ color: "#fff" }}>quantization error</strong>.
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
            step size = range / (2ᴺ − 1)
          </div>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            An angle that lands exactly on a quantization boundary has near-zero
            error. An angle landing exactly <em>between</em> two boundaries — at
            the midpoint of a step — has the worst-case error: up to half the
            step size. Lower resolution means bigger steps, which means bigger
            worst-case error. This is exactly the tradeoff you&apos;ll explore
            in the task below.
          </p>
        </section>

        {/* ── Theory Section 3: Proximity sensing ───────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            3. Proximity Sensing
          </h2>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.7)",
            }}
          >
            A proximity sensor reports whether the end-effector is within a
            fixed detection <strong style={{ color: "#fff" }}>range</strong> of
            a target — computed as straight-line Euclidean distance, the same
            distance metric you used to hit targets in Tutorial 3&apos;s FK
            task. The key difference: a tight detection range (like the one
            you&apos;ll work with below) demands genuine precision across{" "}
            <em>all</em> joints simultaneously, not just an approximate
            approach.
          </p>
        </section>

        {/* ── Hands-on Task ─────────────────────────────────────────────────── */}
        <section style={{ marginBottom: 40 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 12 }}>
            4. Hands-On: Precision Detection & Quantization Error{" "}
            <span style={{ fontSize: 12, color: "#FBBF24", fontWeight: 600 }}>
              (30% of grade)
            </span>
          </h2>
          <TutorialSensorViewer
            key={viewerResetKey}
            onBothCompleteChange={setBothComplete}
          />
        </section>

        {/* ── Quiz ──────────────────────────────────────────────────────────── */}
        <section>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 16 }}>
            Check Your Understanding
          </h2>

          <QuizQuestion
            questionId="q1"
            questionText="1. Why do all prior tutorials' calculations differ from what a real physical robot experiences?"
            options={[
              {
                value: "a",
                label:
                  "They don't differ — simulation is always identical to reality",
              },
              { value: "b", label: "Real robots move faster than simulations" },
              {
                value: "c",
                label:
                  "Prior tutorials used perfect, noise-free commanded angles; real hardware must measure its actual state via sensors",
              },
              {
                value: "d",
                label: "Simulations don't use joint angles at all",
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
            questionText="2. How many discrete counts does a 5-bit encoder have across its range?"
            options={[
              { value: "a", label: "32 (2^5)" },
              { value: "b", label: "5" },
              { value: "c", label: "4096" },
              { value: "d", label: "10" },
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
            questionText="3. When does an encoder's quantization error reach its worst case?"
            options={[
              { value: "a", label: "When resolution is very high (many bits)" },
              {
                value: "b",
                label: "It's constant regardless of angle or resolution",
              },
              {
                value: "c",
                label:
                  "When the angle lands exactly on a quantization boundary",
              },
              {
                value: "d",
                label:
                  "When the angle lands exactly midway between two quantization steps",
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
            questionText="4. What distance metric does the proximity sensor use to determine detection?"
            options={[
              { value: "a", label: "Manhattan (grid) distance" },
              { value: "b", label: "Straight-line Euclidean distance" },
              { value: "c", label: "Angular distance in degrees" },
              { value: "d", label: "It doesn't use distance at all" },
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
            questionText="5. If you lower an encoder's resolution from 12-bit to 5-bit, what happens to the quantization step size?"
            options={[
              { value: "a", label: "It stays exactly the same" },
              { value: "b", label: "It becomes smaller (finer resolution)" },
              {
                value: "c",
                label:
                  "It becomes larger (coarser resolution) — fewer counts across the same range",
              },
              { value: "d", label: "Step size is unrelated to resolution" },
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
                : bothComplete !== true
                  ? "Complete both parts of the hands-on task above first"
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
                  ? "Tutorial 10 (Capstone) is now unlocked!"
                  : !result?.quizPassed && !result?.handsOnPassed
                    ? "You need to pass both the quiz (50%+) and the hands-on task. Review the material and try again."
                    : !result?.quizPassed
                      ? "Your hands-on task passed, but the quiz needs at least 50% correct. Review the theory above and retake."
                      : "The quiz passed, but you haven't completed both parts of the sensor task yet — try again."}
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
                      setBothComplete(null);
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
