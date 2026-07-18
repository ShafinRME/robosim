"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { sendEmail } from "@/lib/email/send";
import { welcomeEmailTemplate } from "@/lib/email/templates";

// Retries transient network-level auth failures (AuthRetryableFetchError —
// a failed fetch to Supabase's Auth API, not a validation error like
// "email taken"). Supabase's own client names this error type
// specifically to signal it's safe/expected to retry. Exponential-ish
// backoff (300ms, 900ms) keeps total added latency small while giving a
// transient blip or cold-start a real chance to resolve.
async function signUpWithRetry(
  supabase: Awaited<ReturnType<typeof createClient>>,
  params: Parameters<
    Awaited<ReturnType<typeof createClient>>["auth"]["signUp"]
  >[0],
  maxAttempts = 3,
) {
  let lastError: Awaited<ReturnType<typeof supabase.auth.signUp>>["error"] =
    null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const { error } = await supabase.auth.signUp(params);

    if (!error) return { error: null };

    lastError = error;

    const isRetryable = error.name === "AuthRetryableFetchError";
    if (!isRetryable || attempt === maxAttempts) break;

    console.warn(
      `[SIGNUP] Retryable error on attempt ${attempt}/${maxAttempts}, retrying...`,
    );
    await new Promise((resolve) => setTimeout(resolve, attempt * 300));
  }

  return { error: lastError };
}

export async function signup(formData: FormData) {
  const supabase = await createClient();

  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const firstName = formData.get("firstName") as string;
  const lastName = formData.get("lastName") as string;
  const university = formData.get("university") as string;
  const department = formData.get("department") as string;

  const { error } = await signUpWithRetry(supabase, {
    email,
    password,
    options: {
      data: {
        first_name: firstName,
        last_name: lastName,
        university,
        department,
      },
    },
  });

  if (error) {
    console.error("[SIGNUP] Supabase signUp error after retries:", {
      message: error.message,
      status: error.status,
      code: error.code,
      name: error.name,
    });

    const userMessage =
      error.name === "AuthRetryableFetchError"
        ? "We're having trouble connecting right now. Please try again in a moment."
        : error.message || "Signup failed — please try again";

    redirect(`/auth/signup?error=${encodeURIComponent(userMessage)}`);
  }

  // Fire-and-forget: a failed welcome email must never block signup.
  // Supabase already sends its own confirmation email separately — this
  // is a supplementary welcome, not the account-verification step.
  sendEmail({
    to: email,
    ...welcomeEmailTemplate({ firstName }),
  }).catch((err) => {
    console.error("[SIGNUP] Welcome email failed:", err);
  });

  redirect("/auth/login?message=Check your email to confirm your account");
}

export async function login(formData: FormData) {
  const supabase = await createClient();

  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  let lastError: Awaited<
    ReturnType<typeof supabase.auth.signInWithPassword>
  >["error"] = null;

  for (let attempt = 1; attempt <= 3; attempt++) {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (!error) {
      redirect("/landing");
    }

    lastError = error;
    if (error.name !== "AuthRetryableFetchError" || attempt === 3) break;

    console.warn(
      `[LOGIN] Retryable error on attempt ${attempt}/3, retrying...`,
    );
    await new Promise((resolve) => setTimeout(resolve, attempt * 300));
  }

  if (lastError) {
    console.error("[LOGIN] Supabase signIn error after retries:", {
      message: lastError.message,
      status: lastError.status,
      code: lastError.code,
      name: lastError.name,
    });

    const userMessage =
      lastError.name === "AuthRetryableFetchError"
        ? "We're having trouble connecting right now. Please try again in a moment."
        : lastError.message;

    redirect(`/auth/login?error=${encodeURIComponent(userMessage)}`);
  }
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/auth/login");
}
