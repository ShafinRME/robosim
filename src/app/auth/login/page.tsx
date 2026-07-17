import Link from "next/link";
import { login } from "../actions";
import PasswordField from "@/components/auth/PasswordField";
import SubmitButton from "@/components/auth/SubmitButton";
import AuthBackground from "@/components/auth/AuthBackground";

export default async function LoginPage({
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
          background: "rgba(55,138,221,0.1)",
          border: "1px solid rgba(55,138,221,0.25)",
          marginBottom: 18,
        }}
      >
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: "#378ADD",
            boxShadow: "0 0 6px #378ADD",
            display: "inline-block",
          }}
        />
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#378ADD",
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          Research Access Portal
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
        Welcome back
      </h1>
      <p
        style={{
          fontSize: 14,
          color: "rgba(255,255,255,0.5)",
          marginBottom: 28,
        }}
      >
        Log in to continue to RoboSim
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
        action={login}
        style={{ display: "flex", flexDirection: "column", gap: 16 }}
      >
        <Field name="email" label="Email" type="email" required />
        <PasswordField name="password" label="Password" required />

        <div style={{ textAlign: "right" }}>
          <Link
            href="/auth/forgot-password"
            style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}
          >
            Forgot password?
          </Link>
        </div>

        <SubmitButton pendingLabel="Logging in...">Log In</SubmitButton>
      </form>

      <p
        style={{
          marginTop: 24,
          fontSize: 13,
          color: "rgba(255,255,255,0.5)",
          textAlign: "center",
        }}
      >
        Don&apos;t have an account?{" "}
        <Link href="/auth/signup" style={{ color: "#7F77DD", fontWeight: 600 }}>
          Sign up
        </Link>
      </p>
    </div>
  );
}

function Field({
  name,
  label,
  type = "text",
  required,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
        {label}
      </label>
      <input
        name={name}
        type={type}
        required={required}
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
  );
}
