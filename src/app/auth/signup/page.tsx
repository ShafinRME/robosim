import Link from "next/link";
import { signup } from "../actions";
import PasswordField from "@/components/auth/PasswordField";
import SubmitButton from "@/components/auth/SubmitButton";
import AuthBackground from "@/components/auth/AuthBackground";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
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
          background: "rgba(216,168,45,0.1)",
          border: "1px solid rgba(216,168,45,0.25)",
          marginBottom: 18,
        }}
      >
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: "#D8A82D",
            boxShadow: "0 0 6px #D8A82D",
            display: "inline-block",
          }}
        />
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#D8A82D",
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          Join the Research Cohort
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
        action={signup}
        style={{ display: "flex", flexDirection: "column", gap: 16 }}
      >
        <div className="signup-name-row" style={{ display: "flex", gap: 12 }}>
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

        <SubmitButton pendingLabel="Creating account...">Sign Up</SubmitButton>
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
        <Link href="/auth/login" style={{ color: "#7F77DD", fontWeight: 600 }}>
          Log in
        </Link>
      </p>

      <style>{`
        @media (max-width: 480px) {
          .signup-name-row {
            flex-direction: column !important;
          }
        }
      `}</style>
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
