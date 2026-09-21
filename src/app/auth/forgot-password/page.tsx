import Link from "next/link";
import AuthBackground from "@/components/auth/AuthBackground";
import SubmitButton from "@/components/auth/SubmitButton";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

async function resetPassword(formData: FormData) {
  "use server";
  const supabase = await createClient();
  const email = formData.get("email") as string;

  if (!email || !email.includes("@")) {
    redirect("/auth/forgot-password?error=Please+enter+a+valid+email");
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://robosim-bd.vercel.app"}/auth/reset-password`,
  });

  if (error) {
    redirect(
      `/auth/forgot-password?error=${encodeURIComponent(error.message)}`,
    );
  }

  redirect("/auth/forgot-password?message=Check+your+email+for+a+reset+link");
}

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const params = await searchParams;

  return (
    <div style={{ position: "relative" }}>
      <AuthBackground />

      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 12px",
          borderRadius: 999,
          background: "rgba(127,119,221,0.1)",
          border: "1px solid rgba(127,119,221,0.25)",
          marginBottom: 18,
        }}
      >
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: "#7F77DD",
            boxShadow: "0 0 6px #7F77DD",
            display: "inline-block",
          }}
        />
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#7F77DD",
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          Password Reset
        </span>
      </div>

      <h1
        style={{
          fontSize: 26,
          fontWeight: 800,
          color: "#fff",
          marginBottom: 8,
          letterSpacing: -0.5,
        }}
      >
        Forgot your password?
      </h1>
      <p
        style={{
          fontSize: 14,
          color: "rgba(255,255,255,0.5)",
          marginBottom: 28,
        }}
      >
        Enter your email and we&apos;ll send you a reset link.
      </p>

      {params.message && (
        <div
          style={{
            background: "rgba(29,158,117,0.1)",
            border: "1px solid rgba(29,158,117,0.3)",
            borderRadius: 10,
            padding: "10px 14px",
            marginBottom: 20,
            fontSize: 13,
            color: "#1D9E75",
          }}
        >
          {params.message}
        </div>
      )}

      {params.error && (
        <div
          style={{
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.3)",
            borderRadius: 10,
            padding: "10px 14px",
            marginBottom: 20,
            fontSize: 13,
            color: "#EF4444",
          }}
        >
          {params.error}
        </div>
      )}

      <form
        action={resetPassword}
        style={{ display: "flex", flexDirection: "column", gap: 16 }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
            Email
          </label>
          <input
            name="email"
            type="email"
            required
            placeholder="your@email.com"
            style={{
              padding: "11px 14px",
              borderRadius: 10,
              border: "1px solid rgba(127,119,221,0.25)",
              background: "rgba(255,255,255,0.03)",
              color: "#fff",
              fontSize: 14,
              outline: "none",
            }}
          />
        </div>

        <SubmitButton pendingLabel="Sending reset link...">
          Send Reset Link
        </SubmitButton>
      </form>

      <p
        style={{
          marginTop: 24,
          fontSize: 13,
          color: "rgba(255,255,255,0.5)",
          textAlign: "center",
        }}
      >
        Remember your password?{" "}
        <Link href="/auth/login" style={{ color: "#7F77DD", fontWeight: 600 }}>
          Log in
        </Link>
      </p>
    </div>
  );
}
