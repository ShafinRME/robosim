import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TUTORIALS } from "@/config/tutorials";
import TutorialGrid from "@/components/tutorial/TutorialGrid";

export interface TutorialProgressRow {
  tutorial_number: number;
  completed_at: string | null;
  score: number | null;
}

export default async function TutorialsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth/login?redirect=/tutorials");

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name")
    .eq("id", user.id)
    .single();

  const { data: progressRows } = await supabase
    .from("tutorial_progress")
    .select("tutorial_number, completed_at, score")
    .eq("user_id", user.id);

  const progress: TutorialProgressRow[] = progressRows ?? [];
  const completedNumbers = new Set(
    progress
      .filter((p) => p.completed_at !== null)
      .map((p) => p.tutorial_number),
  );

  // Lock state: a tutorial is unlocked if ALL of its prerequisites are in
  // completedNumbers. Tutorials with no prerequisites (currently just
  // Tutorial 1) are always unlocked. This reads from the prerequisiteNumbers
  // field in tutorials.ts rather than assuming strict linear order, since
  // real course prerequisites aren't always "the one right before it."
  const tutorialsWithState = TUTORIALS.map((t) => {
    const isCompleted = completedNumbers.has(t.number);
    const isUnlocked =
      isCompleted ||
      t.prerequisiteNumbers.every((prereq) => completedNumbers.has(prereq));
    const progressRow = progress.find((p) => p.tutorial_number === t.number);

    return {
      ...t,
      isCompleted,
      isUnlocked,
      score: progressRow?.score ?? null,
    };
  });

  const completedCount = completedNumbers.size;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0a0a0a",
        padding: "40px 24px",
      }}
    >
      <div style={{ maxWidth: 960, margin: "0 auto" }}>
        <h1
          style={{
            fontSize: 26,
            fontWeight: 800,
            color: "#fff",
            marginBottom: 6,
          }}
        >
          Tutorials
        </h1>
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 4,
          }}
        >
          Hi {profile?.first_name ?? "there"} — work through these 10 lessons to
          master robot kinematics, from coordinate frames to designing your own
          manipulator.
        </p>
        <p
          style={{
            fontSize: 13,
            color: "rgba(255,255,255,0.35)",
            marginBottom: 28,
          }}
        >
          {completedCount} of {TUTORIALS.length} completed
        </p>

        <TutorialGrid tutorials={tutorialsWithState} />
      </div>
    </div>
  );
}
