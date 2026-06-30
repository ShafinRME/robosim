import Link from "next/link";
import { login } from "../actions";
import PasswordField from "@/components/auth/PasswordField";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const params = await searchParams;
  return (
    <div>
      <h1
        style={{
          fontSize: 24,
          fontWeight: 700,
          color: "#fff",
          marginBottom: 8,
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
            borderRadius: 8,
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
            borderRadius: 8,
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

        <button
          type="submit"
          style={{
            marginTop: 8,
            padding: "12px 0",
            borderRadius: 8,
            border: "none",
            background: "#7F77DD",
            color: "#fff",
            fontSize: 14,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Log In
        </button>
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
        <Link href="/auth/signup" style={{ color: "#7F77DD" }}>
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
          padding: "10px 12px",
          borderRadius: 8,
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
