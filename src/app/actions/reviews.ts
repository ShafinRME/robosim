"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export interface PublicReview {
  id: string;
  rating: number;
  text: string | null;
  is_verified: boolean;
  created_at: string;
  first_name: string;
  university: string | null;
}

interface ReviewRow {
  id: string;
  rating: number;
  text: string | null;
  is_verified: boolean;
  created_at: string;
  profiles: {
    first_name: string;
    university: string | null;
  } | null;
}

// ── Fetch approved reviews for public display ────────────────────────────────
export async function getApprovedReviews(): Promise<PublicReview[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("reviews")
    .select(
      `
      id,
      rating,
      text,
      is_verified,
      created_at,
      profiles ( first_name, university )
    `,
    )
    .eq("is_approved", true)
    .order("created_at", { ascending: false })
    .limit(12);

  if (error || !data) return [];

  return (data as unknown as ReviewRow[]).map((r) => ({
    id: r.id,
    rating: r.rating,
    text: r.text,
    is_verified: r.is_verified,
    created_at: r.created_at,
    first_name: r.profiles?.first_name ?? "Anonymous",
    university: r.profiles?.university ?? null,
  }));
}

// ── Submit a new review ───────────────────────────────────────────────────────
export async function submitReview(formData: FormData): Promise<{
  success: boolean;
  error?: string;
}> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "You must be logged in to leave a review" };
  }

  const rating = parseInt(formData.get("rating") as string, 10);
  const text = (formData.get("text") as string)?.trim();

  if (!rating || rating < 1 || rating > 5) {
    return { success: false, error: "Please select a rating between 1 and 5" };
  }

  if (!text || text.length < 10) {
    return { success: false, error: "Please write at least 10 characters" };
  }

  if (text.length > 1000) {
    return { success: false, error: "Review must be under 1000 characters" };
  }

  // Check if user already has a review — prevent duplicates
  const { data: existing } = await supabase
    .from("reviews")
    .select("id")
    .eq("user_id", user.id)
    .single();

  if (existing) {
    return {
      success: false,
      error: "You've already submitted a review. Thank you!",
    };
  }

  const { error } = await supabase.from("reviews").insert({
    user_id: user.id,
    rating,
    text,
    is_verified: true, // they're a logged-in RoboSim user
    is_approved: false, // requires admin approval before showing publicly
  });

  if (error) {
    return { success: false, error: "Something went wrong. Please try again." };
  }

  revalidatePath("/landing");
  return { success: true };
}
