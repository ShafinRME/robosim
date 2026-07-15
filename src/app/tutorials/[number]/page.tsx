import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTutorialByNumber } from "@/config/tutorials";
import Tutorial1 from "@/components/tutorial/lessons/Tutorial1";
import Tutorial2 from "@/components/tutorial/lessons/Tutorial2";
import Tutorial3 from "@/components/tutorial/lessons/Tutorial3";
import Tutorial4 from "@/components/tutorial/lessons/Tutorial4";
import Tutorial5 from "@/components/tutorial/lessons/Tutorial5";
import Tutorial6 from "@/components/tutorial/lessons/Tutorial6";
import Tutorial7 from "@/components/tutorial/lessons/Tutorial7";
import Tutorial8 from "@/components/tutorial/lessons/Tutorial8";
import Tutorial9 from "@/components/tutorial/lessons/Tutorial9";
import Tutorial10 from "@/components/tutorial/lessons/Tutorial10";

export default async function TutorialPage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = await params;
  const tutorialNumber = parseInt(number, 10);

  if (isNaN(tutorialNumber)) notFound();

  const tutorial = getTutorialByNumber(tutorialNumber);
  if (!tutorial) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/auth/login?redirect=/tutorials/${tutorialNumber}`);

  // Prerequisite guard — same defense-in-depth check as startTutorial(),
  // done here too so a locked tutorial's page never even renders for a
  // user who navigated here directly via URL.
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
      redirect("/tutorials?error=locked");
    }
  }

  // Only Tutorial 1 exists so far — Days 57-63 add the rest. Each is its
  // own component under components/tutorial/lessons/, dispatched by number.
  switch (tutorialNumber) {
    case 1:
      return <Tutorial1 />;
    case 2:
      return <Tutorial2 />;
    case 3:
      return <Tutorial3 />;
    case 4:
      return <Tutorial4 />;
    case 5:
      return <Tutorial5 />;
    case 6:
      return <Tutorial6 />;
    case 7:
      return <Tutorial7 />;
    case 8:
      return <Tutorial8 />;
    case 9:
      return <Tutorial9 />;
    case 10:
      return <Tutorial10 />;
    default:
      notFound();
  }
}
