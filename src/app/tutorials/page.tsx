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
    .select("first_name, role")
    .eq("id", user.id)
    .single();

  const dashboardHref =
    profile?.role === "admin"
      ? "/dashboard/admin"
      : profile?.role === "premium"
        ? "/dashboard/premium"
        : "/dashboard";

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
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 20,
          }}
        >
          <a
            href={dashboardHref}
            style={{
              fontSize: 13,
              color: "rgba(255,255,255,0.45)",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            ← Dashboard
          </a>
          <a
            href="/landing"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              textDecoration: "none",
            }}
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                background: "linear-gradient(135deg, #7F77DD, #378ADD)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 14,
              }}
            >
              🦾
            </div>
            <span style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>
              RoboSim
            </span>
          </a>
        </div>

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
            marginBottom: completedCount === TUTORIALS.length ? 16 : 28,
          }}
        >
          {completedCount} of {TUTORIALS.length} completed
        </p>

        {completedCount === TUTORIALS.length && (
          <div
            style={{
              background:
                "linear-gradient(135deg, rgba(251,191,36,0.1), rgba(216,90,48,0.08))",
              border: "1px solid rgba(251,191,36,0.3)",
              borderRadius: 16,
              padding: "24px 28px",
              marginBottom: 28,
              display: "flex",
              alignItems: "center",
              gap: 16,
            }}
          >
            <span style={{ fontSize: 36 }}>🏆</span>
            <div>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 800,
                  color: "#fff",
                  marginBottom: 4,
                }}
              >
                Course Complete
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: "rgba(255,255,255,0.5)",
                  marginBottom: 14,
                }}
              >
                You&apos;ve finished all 10 RoboSim tutorials, including a
                custom-designed and benchmarked robot arm.
              </div>
              <a
                href="/api/certificate"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  color: "#0a0a0a",
                  background: "linear-gradient(135deg, #FBBF24, #D85A30)",
                  padding: "10px 18px",
                  borderRadius: 10,
                  textDecoration: "none",
                }}
              >
                ⬇ Download Certificate
              </a>
            </div>
          </div>
        )}

        <TutorialGrid tutorials={tutorialsWithState} />
      </div>
    </div>
  );
}
