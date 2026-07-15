import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { renderCertificatePdf } from "@/lib/certificate/generateCertificate";

export async function GET() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  // Re-verify completion server-side against the capstone (tutorial 10)
  // row — never trust that the client reached this route because the UI
  // showed a "Course Complete" banner.
  const { data: capstoneRow } = await supabase
    .from("tutorial_progress")
    .select("id, completed_at")
    .eq("user_id", user.id)
    .eq("tutorial_number", 10)
    .not("completed_at", "is", null)
    .single();

  if (!capstoneRow) {
    return NextResponse.json(
      { error: "Capstone tutorial not completed" },
      { status: 403 },
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name, last_name")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const fullName = `${profile.first_name} ${profile.last_name}`.trim();

  const completionDate = new Date(
    capstoneRow.completed_at as string,
  ).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Real, traceable reference id — derived from the capstone row's own
  // primary key, not a randomly invented value.
  const certificateId = `RS-${capstoneRow.id.slice(0, 8).toUpperCase()}`;

  const pdfBuffer = await renderCertificatePdf({
    fullName,
    completionDate,
    certificateId,
  });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="RoboSim-Certificate-${certificateId}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
