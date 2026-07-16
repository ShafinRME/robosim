"use server";

import { createClient } from "@/lib/supabase/server";
import { RobotConfig } from "@/types/robot";
import { UR5, SCARA, PLANAR_3DOF } from "@/config/robots";

interface DHParamRow {
  joint: number;
  name: string;
  a: number;
  d: number;
  alpha: number;
  theta: number;
}

interface SaveDesignParams {
  name: string;
  description: string;
  config: RobotConfig;
  benchmarkResults: unknown; // BenchmarkReport, kept loosely typed here since
  // this action only stores it as JSONB — the shape is owned by benchmarkRunner.ts
}

// A saved design only counts as "custom" if its DH table differs from every
// stock config — otherwise a student could re-save an untouched UR5/SCARA/
// Planar default and pass the capstone without actually designing anything.
function isCustomDesign(config: RobotConfig): boolean {
  const stockConfigs = [UR5, SCARA, PLANAR_3DOF];
  for (const stock of stockConfigs) {
    if (stock.joints.length !== config.joints.length) continue;
    const identical = stock.joints.every((stockJoint, i) => {
      const p = config.joints[i].dhParams;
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

export async function saveRobotDesign({
  name,
  description,
  config,
  benchmarkResults,
}: SaveDesignParams): Promise<{
  success: boolean;
  error?: string;
  isCustom?: boolean;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Not authenticated" };

  if (!name.trim() || name.length > 100) {
    return { success: false, error: "Name must be 1-100 characters" };
  }
  if (description.length > 500) {
    return {
      success: false,
      error: "Description must be under 500 characters",
    };
  }

  // ── Cap: max 20 saved designs per user, total (not time-windowed) ────────
  // Designs are meant to represent genuine capstone attempts, not an
  // unbounded feed — without a cap, a script could insert indefinitely,
  // degrading every future query against this user's rows (including the
  // capstone grading check in tutorial.ts) and growing JSONB storage with
  // no bound. 20 comfortably covers real iterative attempts.
  const { count: existingCount, error: countError } = await supabase
    .from("robot_designs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  if (!countError && existingCount !== null && existingCount >= 20) {
    return {
      success: false,
      error:
        "You've reached the maximum of 20 saved designs. Delete an old one from your list to save a new design.",
    };
  }

  const dhTable: DHParamRow[] = config.joints.map((joint, i) => ({
    joint: i + 1,
    name: joint.name,
    a: joint.dhParams.a,
    d: joint.dhParams.d,
    alpha: joint.dhParams.alpha,
    theta: joint.dhParams.theta,
  }));

  const custom = isCustomDesign(config);

  const { error } = await supabase.from("robot_designs").insert({
    user_id: user.id,
    name: name.trim(),
    description: description.trim(),
    dh_parameters: dhTable,
    benchmark_results: benchmarkResults,
  });

  if (error) {
    return { success: false, error: "Failed to save design" };
  }

  return { success: true, isCustom: custom };
}

export interface SavedDesignSummary {
  id: string;
  name: string;
  created_at: string;
  benchmark_results: {
    ik?: { successRate: number } | null;
  } | null;
  dh_parameters: DHParamRow[];
}

export async function getMyRobotDesigns(): Promise<{
  success: boolean;
  designs?: SavedDesignSummary[];
  error?: string;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Not authenticated" };

  const { data, error } = await supabase
    .from("robot_designs")
    .select("id, name, created_at, benchmark_results, dh_parameters")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    return { success: false, error: "Failed to fetch designs" };
  }

  return { success: true, designs: (data ?? []) as SavedDesignSummary[] };
}

export async function deleteRobotDesign(
  designId: string,
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Not authenticated" };

  // .eq("user_id", user.id) here is defense in depth on top of RLS, not a
  // substitute for it — RLS's "using (auth.uid() = user_id)" is what
  // actually enforces this at the DB level, this just avoids a wasted
  // round trip if someone passes another user's id.
  const { error } = await supabase
    .from("robot_designs")
    .delete()
    .eq("id", designId)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: "Failed to delete design" };
  }

  return { success: true };
}
