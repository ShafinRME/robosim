"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { sendEmail } from "@/lib/email/send";
import { welcomeEmailTemplate } from "@/lib/email/templates";

export async function signup(formData: FormData) {
  const supabase = await createClient();

  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const firstName = formData.get("firstName") as string;
  const lastName = formData.get("lastName") as string;
  const university = formData.get("university") as string;
  const department = formData.get("department") as string;

  const { error } = await supabase.auth.signUp({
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
    console.error("[SIGNUP] Supabase signUp error:", {
      message: error.message,
      status: error.status,
      code: error.code,
      name: error.name,
    });
    redirect(
      `/auth/signup?error=${encodeURIComponent(error.message || "Signup failed — please try again")}`,
    );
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

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    redirect(`/auth/login?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/landing");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/auth/login");
}
