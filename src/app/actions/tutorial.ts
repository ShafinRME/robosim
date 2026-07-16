"use server";

import { createClient } from "@/lib/supabase/server";
import { TUTORIALS, getTutorialByNumber } from "@/config/tutorials";
import { UR5, SCARA, PLANAR_3DOF } from "@/config/robots";

// Mirrors isCustomDesign() in robotDesigns.ts and isCustomDHTable() in
// Tutorial10.tsx — kept in sync across all three call sites intentionally,
// since this is the same real-world question ("is this DH table different
// from every stock config") asked in three different contexts.
interface StoredDHRow {
  a: number;
  d: number;
  alpha: number;
}

function isCustomDesign(dhParams: StoredDHRow[]): boolean {
  const stockConfigs = [UR5, SCARA, PLANAR_3DOF];
  for (const stock of stockConfigs) {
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

// Same threshold as MIN_IK_SUCCESS_RATE in Tutorial10.tsx — 40%, based on
// observed stock-UR5 baseline performance of ~48-58% across runs.
const CAPSTONE_MIN_IK_SUCCESS_RATE = 40;

const PASS_THRESHOLD_PERCENT = 50;

// ── Start (or resume) a tutorial ─────────────────────────────────────────────
// Called when the tutorial page loads. Creates a tutorial_progress row with
// started_at if one doesn't already exist — idempotent, safe to call on
// every page visit (UNIQUE(user_id, tutorial_number) prevents duplicates).
export async function startTutorial(
  tutorialNumber: number,
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Not authenticated" };

  const tutorial = getTutorialByNumber(tutorialNumber);
  if (!tutorial) return { success: false, error: "Invalid tutorial number" };

  // Verify prerequisites are met — defense in depth, mirrors the lock
  // logic already computed client-side in the /tutorials list page.
  // A user could otherwise type /tutorials/5 directly in the URL bar.
  if (tutorial.prerequisiteNumbers.length > 0) {
    const { data: completedRows } = await supabase
      .from("tutorial_progress")
      .select("tutorial_number")
      .eq("user_id", user.id)
      .not("completed_at", "is", null);

    const completedSet = new Set(
      (completedRows ?? []).map((r) => r.tutorial_number),
    );
    const prereqsMet = tutorial.prerequisiteNumbers.every((n) =>
      completedSet.has(n),
    );

    if (!prereqsMet) {
      return {
        success: false,
        error: "Complete the prerequisite tutorials first",
      };
    }
  }

  // Insert only if no row exists yet — ignore conflict on the UNIQUE
  // constraint rather than erroring on repeat visits.
  const { data: existing } = await supabase
    .from("tutorial_progress")
    .select("id")
    .eq("user_id", user.id)
    .eq("tutorial_number", tutorialNumber)
    .single();

  if (!existing) {
    const { error: insertError } = await supabase
      .from("tutorial_progress")
      .insert({
        user_id: user.id,
        tutorial_number: tutorialNumber,
        started_at: new Date().toISOString(),
      });

    if (insertError) {
      return { success: false, error: "Failed to start tutorial" };
    }
  }

  return { success: true };
}

// ── Submit answers and grade ─────────────────────────────────────────────────
export interface HandsOnTask {
  // The measured value the task is checking (e.g. a joint angle in degrees).
  // Server re-verifies this falls in [min, max] rather than trusting a
  // client-reported "completed" boolean — same trust model as the MCQ
  // grading key, appropriate for formative work, not exam-grade security.
  value: number;
  min: number;
  max: number;
  weightPercent: number; // e.g. 30 — how much of the total grade this is worth
}

export interface TutorialSubmission {
  tutorialNumber: number;
  answers: Record<string, string | number>; // questionId -> selected answer
  correctAnswers: Record<string, string | number>; // grading key, sent from
  // the client's own question set — safe because it only affects *this*
  // user's own score, never another user's data or a privileged action.
  handsOnTask?: HandsOnTask;
}

export async function submitTutorial({
  tutorialNumber,
  answers,
  correctAnswers,
  handsOnTask,
}: TutorialSubmission): Promise<{
  success: boolean;
  score?: number;
  passed?: boolean;
  quizPassed?: boolean;
  handsOnPassed?: boolean;
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Not authenticated" };

  const totalQuestions = Object.keys(correctAnswers).length;
  if (totalQuestions === 0) {
    return { success: false, error: "No questions to grade" };
  }

  let correctCount = 0;
  for (const [questionId, correctAnswer] of Object.entries(correctAnswers)) {
    if (answers[questionId] === correctAnswer) correctCount++;
  }

  const quizWeightPercent = handsOnTask ? 100 - handsOnTask.weightPercent : 100;
  const quizScorePercent = (correctCount / totalQuestions) * 100; // out of 100, for pass check
  const quizScore = (correctCount / totalQuestions) * quizWeightPercent; // weighted, for total score display

  // Server-side re-check of the hands-on task — never trust a client
  // "taskDone: true" flag directly, verify the actual measured value
  // against the same range the UI used.
  //
  // Tutorial 10 (capstone) is a special case: unlike T1-T9, where the
  // hands-on value is a live physics measurement (joint angle, torque,
  // etc.) that's cheap to re-derive from client-sent state, the capstone's
  // "value" is a claim about a row existing in robot_designs. That claim
  // must be checked against the real table, not trusted from the client —
  // this data feeds the IEEE paper, so it needs to be actually true, not
  // just self-reported.
  let handsOnScore = 0;
  let handsOnPassed = true; // no hands-on task = trivially satisfied

  if (tutorialNumber === 10) {
    const { data: designRows } = await supabase
      .from("robot_designs")
      .select("dh_parameters, benchmark_results")
      .eq("user_id", user.id)
      .limit(20);

    const hasQualifyingDesign = (designRows ?? []).some((row) => {
      const dhParams = (row.dh_parameters ?? []) as StoredDHRow[];
      const successRate =
        (row.benchmark_results as { ik?: { successRate?: number } } | null)?.ik
          ?.successRate ?? 0;
      return (
        isCustomDesign(dhParams) && successRate >= CAPSTONE_MIN_IK_SUCCESS_RATE
      );
    });

    handsOnPassed = hasQualifyingDesign;
    handsOnScore = handsOnPassed ? (handsOnTask?.weightPercent ?? 30) : 0;
  } else if (handsOnTask) {
    handsOnPassed =
      handsOnTask.value >= handsOnTask.min &&
      handsOnTask.value <= handsOnTask.max;
    handsOnScore = handsOnPassed ? handsOnTask.weightPercent : 0;
  }

  const score = Math.round(quizScore + handsOnScore);

  // Both components must independently clear the bar — a strong quiz score
  // can't compensate for a skipped/failed hands-on task, and vice versa.
  // This matters for a research/education platform: passing must mean the
  // student demonstrated BOTH conceptual understanding AND practical skill,
  // not one masking a gap in the other.
  const quizPassed = quizScorePercent >= PASS_THRESHOLD_PERCENT;
  const passed = quizPassed && handsOnPassed;

  // Fetch existing row to preserve started_at and time_spent_minutes calc
  const { data: existingRow } = await supabase
    .from("tutorial_progress")
    .select("started_at")
    .eq("user_id", user.id)
    .eq("tutorial_number", tutorialNumber)
    .single();

  const now = new Date();
  const timeSpentMinutes = existingRow?.started_at
    ? Math.max(
        1,
        Math.round(
          (now.getTime() - new Date(existingRow.started_at).getTime()) / 60000,
        ),
      )
    : null;

  const { error: updateError } = await supabase
    .from("tutorial_progress")
    .update({
      // Only mark completed_at if they actually passed — a below-threshold
      // attempt updates the score/answers so they can see what they missed,
      // but does NOT unlock the next tutorial or count toward completion.
      completed_at: passed ? now.toISOString() : null,
      answers,
      score,
      time_spent_minutes: timeSpentMinutes,
    })
    .eq("user_id", user.id)
    .eq("tutorial_number", tutorialNumber);

  if (updateError) {
    return { success: false, error: "Failed to save submission" };
  }

  return { success: true, score, passed, quizPassed, handsOnPassed };
}
