"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authenticate, consumeAttempt, registerAccount, revokeSession, SESSION_COOKIE, createResetToken, resetAccountPassword } from "@/lib/auth/core";
import { setSessionCookie } from "@/lib/auth/session";
import { sendEmail } from "@/lib/email/send";

const field = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
const validEmail = (email: string) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const validPassword = (password: string) => password.length >= 8 && password.length <= 128;
function siteUrl() {
  const url = process.env.APP_URL ?? process.env.NEXT_PUBLIC_SITE_URL;
  if (!url && process.env.NODE_ENV === "production") throw new Error("APP_URL must be set in production");
  return (url ?? "http://localhost:3001").replace(/\/$/, "");
}

export async function signup(formData: FormData) {
  const email = field(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const firstName = field(formData, "firstName");
  const lastName = field(formData, "lastName");
  const university = field(formData, "university");
  const department = field(formData, "department");
  if (!validEmail(email) || !validPassword(password) || !firstName || !lastName || [firstName, lastName, university, department].some(v => v.length > 200)) {
    redirect("/auth/signup?error=Enter+valid+details+and+a+password+of+8+to+128+characters");
  }
  if (!await consumeAttempt(`signup:${email}`, 5)) redirect("/auth/signup?error=Too+many+attempts.+Try+again+in+15+minutes");
  let token: string;
  try {
    token = await registerAccount({ email, password, firstName, lastName, university, department });
  } catch (error) {
    const duplicate = error && typeof error === "object" && "code" in error && error.code === "23505";
    if (duplicate) redirect("/auth/login?message=If+you+already+have+an+account,+log+in+or+reset+your+password");
    console.error("[AUTH] Could not register account");
    redirect("/auth/signup?error=Could+not+create+account.+Please+try+again");
  }
  const link = `${siteUrl()}/auth/verify?token=${token}`;
  const sent = await sendEmail({ to: email, subject: "Verify your RoboSim account", html: `<p>Welcome to RoboSim.</p><p><a href="${link}">Verify your email address</a></p><p>This link expires in 24 hours.</p>` });
  if (!sent.success) redirect("/auth/login?error=Account+created,+but+verification+email+could+not+be+sent.+Please+contact+support");
  redirect("/auth/login?message=Check+your+email+to+verify+your+account");
}

export async function login(formData: FormData) {
  const email = field(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!validEmail(email) || !validPassword(password)) redirect("/auth/login?error=Invalid+email+or+password");
  if (!await consumeAttempt(`login:${email}`)) redirect("/auth/login?error=Too+many+attempts.+Try+again+in+15+minutes");
  const token = await authenticate(email, password);
  if (!token) redirect("/auth/login?error=Invalid+email+or+password,+or+email+not+verified");
  await revokeSession((await cookies()).get(SESSION_COOKIE)?.value);
  await setSessionCookie(token);
  redirect("/landing");
}

export async function logout() {
  await revokeSession((await cookies()).get(SESSION_COOKIE)?.value);
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/auth/login");
}

export async function requestPasswordReset(formData: FormData) {
  const email = field(formData, "email").toLowerCase();
  if (!validEmail(email)) redirect("/auth/forgot-password?error=Enter+a+valid+email");
  if (await consumeAttempt(`reset:${email}`, 3)) {
    const token = await createResetToken(email);
    if (token) {
      const link = `${siteUrl()}/auth/reset-password?token=${token}`;
      await sendEmail({ to: email, subject: "Reset your RoboSim password", html: `<p><a href="${link}">Reset your password</a></p><p>This link expires in one hour. If you did not request this, you can ignore it.</p>` });
    }
  }
  redirect("/auth/forgot-password?message=If+an+account+exists,+a+reset+link+has+been+sent");
}

export async function updatePassword(formData: FormData) {
  const token = field(formData, "token");
  const password = String(formData.get("password") ?? "");
  if (!validPassword(password)) redirect(`/auth/reset-password?token=${encodeURIComponent(token)}&error=Use+8+to+128+characters`);
  if (!await consumeAttempt(`reset-token:${token}`, 5)) redirect("/auth/reset-password?error=Too+many+attempts");
  if (!await resetAccountPassword(token, password)) redirect("/auth/reset-password?error=Invalid+or+expired+reset+link");
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/auth/login?message=Password+updated.+Please+log+in");
}
