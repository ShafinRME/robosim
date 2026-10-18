import Link from "next/link";
import { updatePassword } from "../actions";
import SubmitButton from "@/components/auth/SubmitButton";
import AuthBackground from "@/components/auth/AuthBackground";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  return <div style={{ position: "relative", color: "white" }}>
    <AuthBackground />
    <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 16 }}>Set a new password</h1>
    {error && <p role="alert" style={{ color: "#EF4444", marginBottom: 16 }}>{error}</p>}
    {token ? <form action={updatePassword} style={{ display: "grid", gap: 16 }}>
      <input type="hidden" name="token" value={token} />
      <label htmlFor="password">New password</label>
      <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} style={{ padding: 12, border: "1px solid #7F77DD", borderRadius: 8 }} />
      <SubmitButton pendingLabel="Updating...">Update Password</SubmitButton>
    </form> : <p>Request a fresh password reset link to continue.</p>}
    <p style={{ marginTop: 24 }}><Link href="/auth/forgot-password">Request another reset link</Link></p>
  </div>;
}
