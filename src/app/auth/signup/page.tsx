import Link from "next/link";
import { signup } from "../actions";
import PasswordField from "@/components/auth/PasswordField";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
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
        Create your account
      </h1>
      <p
        style={{
          fontSize: 14,
          color: "rgba(255,255,255,0.5)",
          marginBottom: 28,
        }}
      >
        Join RoboSim to start simulating robot arms
      </p>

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
        action={signup}
        style={{ display: "flex", flexDirection: "column", gap: 16 }}
      >
        <div style={{ display: "flex", gap: 12 }}>
          <Field name="firstName" label="First Name" required />
          <Field name="lastName" label="Last Name" required />
        </div>

        <Field name="email" label="Email" type="email" required />
        <PasswordField
          name="password"
          label="Password"
          required
          minLength={6}
        />

        <Field name="university" label="University" required />
        <Field name="department" label="Department" required />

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
          Sign Up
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
        Already have an account?{" "}
        <Link href="/auth/login" style={{ color: "#7F77DD" }}>
          Log in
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
  minLength,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  minLength?: number;
}) {
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{ fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
        {label}
      </label>
      <input
        name={name}
        type={type}
        required={required}
        minLength={minLength}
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
