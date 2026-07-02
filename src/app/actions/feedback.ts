"use server";

import { createClient } from "@/lib/supabase/server";

export async function submitFeedback(formData: FormData): Promise<{
  success: boolean;
  error?: string;
}> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let name = (formData.get("name") as string)?.trim();
  let email = (formData.get("email") as string)?.trim();
  const message = (formData.get("message") as string)?.trim();
  const category = formData.get("category") as string;

  // Logged-in users: always use verified account details, ignore client input
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("first_name, last_name, email")
      .eq("id", user.id)
      .single();

    if (profile) {
      name = `${profile.first_name} ${profile.last_name}`.trim();
      email = profile.email;
    }
  }

  if (!name || name.length < 2) {
    return { success: false, error: "Please enter your name" };
  }

  if (!email || !email.includes("@")) {
    return { success: false, error: "Please enter a valid email" };
  }

  if (!message || message.length < 10) {
    return { success: false, error: "Please write at least 10 characters" };
  }

  if (message.length > 2000) {
    return { success: false, error: "Message must be under 2000 characters" };
  }

  if (name.length > 100) {
    return { success: false, error: "Name must be under 100 characters" };
  }

  if (email.length > 254) {
    return { success: false, error: "Email address is too long" };
  }

  if (!["bug", "feature", "general"].includes(category)) {
    return { success: false, error: "Please select a valid category" };
  }

  // ── Rate limit: max 3 submissions per email per 24 hours ─────────────────
  const twentyFourHoursAgo = new Date(
    Date.now() - 24 * 60 * 60 * 1000,
  ).toISOString();

  const { count, error: countError } = await supabase
    .from("feedback")
    .select("id", { count: "exact", head: true })
    .eq("email", email)
    .gte("created_at", twentyFourHoursAgo);

  if (!countError && count !== null && count >= 3) {
    return {
      success: false,
      error:
        "You've reached the daily limit for feedback submissions. Please try again tomorrow.",
    };
  }

  const { error } = await supabase.from("feedback").insert({
    user_id: user?.id ?? null,
    name,
    email,
    message,
    category,
  });

  if (error) {
    return { success: false, error: "Something went wrong. Please try again." };
  }

  return { success: true };
}
