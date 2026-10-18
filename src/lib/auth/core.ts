import "server-only";
import { database, query } from "@/lib/db/sql";
import { hashPassword, newToken, tokenHash, verifyPassword } from "./crypto";
import type { Role } from "@/lib/db/schema";

export const SESSION_COOKIE = "robosim_session";
export const SESSION_SECONDS = 60 * 60 * 24 * 7;
export interface User { id: string; email: string; role: Role; first_name: string }
const validToken = (token?: string) => !!token && /^[a-f0-9]{64}$/.test(token);

export async function findSession(token?: string): Promise<User | null> {
  if (!validToken(token)) return null;
  const rows = await query<User>(`SELECT u.id, u.email, p.role, p.first_name
    FROM public.auth_sessions s JOIN public.app_users u ON u.id = s.user_id
    JOIN public.profiles p ON p.id = u.id
    WHERE s.token_hash = $1 AND s.expires_at > now() AND u.email_verified_at IS NOT NULL`, [tokenHash(token!)]);
  return rows[0] ?? null;
}

// Rate limits are persistent and shared across processes and serverless workers.
export async function consumeAttempt(key: string, maximum = 10) {
  const rows = await query<{ attempts: number }>(`INSERT INTO public.auth_rate_limits(key_hash) VALUES ($1)
    ON CONFLICT (key_hash) DO UPDATE SET
      attempts = CASE WHEN auth_rate_limits.window_start < now() - interval '15 minutes' THEN 1 ELSE auth_rate_limits.attempts + 1 END,
      window_start = CASE WHEN auth_rate_limits.window_start < now() - interval '15 minutes' THEN now() ELSE auth_rate_limits.window_start END
    RETURNING attempts`, [tokenHash(key)]);
  return rows[0].attempts <= maximum;
}

export async function registerAccount(input: { email: string; password: string; firstName: string; lastName: string; university: string; department: string }) {
  const id = crypto.randomUUID();
  const token = newToken();
  const sql = database();
  const passwordHash = await hashPassword(input.password);
  await sql.transaction([
    sql.query("INSERT INTO public.app_users(id, email, password_hash) VALUES ($1,$2,$3)", [id, input.email, passwordHash]),
    sql.query("INSERT INTO public.profiles(id,email,first_name,last_name,university,department) VALUES ($1,$2,$3,$4,$5,$6)", [id, input.email, input.firstName, input.lastName, input.university, input.department]),
    sql.query("INSERT INTO public.auth_tokens(token_hash,user_id,purpose,expires_at) VALUES ($1,$2,'verify',now() + interval '24 hours')", [tokenHash(token), id]),
  ]);
  return token;
}

export async function authenticate(email: string, password: string) {
  const [user] = await query<{ id: string; password_hash: string; email_verified_at: string | null }>("SELECT id,password_hash,email_verified_at FROM public.app_users WHERE email = $1", [email]);
  // Use the same KDF for missing accounts to avoid an account enumeration timer.
  const dummy = "scrypt:00000000000000000000000000000000:" + "0".repeat(128);
  const correct = await verifyPassword(password, user?.password_hash ?? dummy);
  if (!user || !correct || !user.email_verified_at) return null;
  const token = newToken();
  await query("INSERT INTO public.auth_sessions(token_hash,user_id,expires_at) VALUES ($1,$2,now() + interval '7 days')", [tokenHash(token), user.id]);
  return token;
}

export async function revokeSession(token?: string) {
  if (validToken(token)) await query("DELETE FROM public.auth_sessions WHERE token_hash = $1", [tokenHash(token!)]);
}

export async function verifyEmail(token: string) {
  if (!validToken(token)) return false;
  const rows = await query(`WITH consumed AS (
    DELETE FROM public.auth_tokens WHERE token_hash = $1 AND purpose = 'verify' AND expires_at > now() RETURNING user_id
  ) UPDATE public.app_users SET email_verified_at = now() WHERE id IN (SELECT user_id FROM consumed) RETURNING id`, [tokenHash(token)]);
  return rows.length === 1;
}

export async function createResetToken(email: string) {
  const [user] = await query<{ id: string }>("SELECT id FROM public.app_users WHERE email = $1 AND email_verified_at IS NOT NULL", [email]);
  if (!user) return null;
  const token = newToken();
  const sql = database();
  await sql.transaction([
    sql.query("DELETE FROM public.auth_tokens WHERE user_id = $1 AND purpose = 'reset'", [user.id]),
    sql.query("INSERT INTO public.auth_tokens(token_hash,user_id,purpose,expires_at) VALUES ($1,$2,'reset',now() + interval '1 hour')", [tokenHash(token), user.id]),
  ]);
  return token;
}

export async function resetAccountPassword(token: string, password: string) {
  if (!validToken(token)) return false;
  const hashed = await hashPassword(password);
  const rows = await query(`WITH consumed AS (
      DELETE FROM public.auth_tokens WHERE token_hash = $1 AND purpose = 'reset' AND expires_at > now() RETURNING user_id
    ), changed AS (
      UPDATE public.app_users SET password_hash = $2 WHERE id IN (SELECT user_id FROM consumed) RETURNING id
    ), revoked AS (
      DELETE FROM public.auth_sessions WHERE user_id IN (SELECT id FROM changed)
    ), invalidated AS (
      DELETE FROM public.auth_tokens WHERE purpose = 'reset' AND user_id IN (SELECT id FROM changed)
    ) SELECT id FROM changed`, [tokenHash(token), hashed]);
  return rows.length === 1;
}

export async function expireMembership(userId: string) {
  // No caller-supplied role or expiry: the database decides whether downgrade
  // is warranted. An active, unexpired membership always wins.
  const rows = await query(`WITH downgraded AS (
    UPDATE public.profiles p SET role = 'normal', updated_at = now()
    WHERE p.id = $1 AND p.role = 'premium' AND NOT EXISTS (
      SELECT 1 FROM public.memberships m WHERE m.user_id = p.id AND m.is_active AND m.expires_at > now()
    ) RETURNING id
  ), deactivated AS (
    UPDATE public.memberships SET is_active = false WHERE user_id IN (SELECT id FROM downgraded)
  ) SELECT id FROM downgraded`, [userId]);
  return rows.length > 0;
}
