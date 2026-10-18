import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { hashPassword } from "../src/lib/auth/crypto";

interface SeedAccount { role: "admin" | "normal" | "premium"; email: string; password: string }
async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url || !new URL(url).hostname.endsWith(".neon.tech")) throw new Error("A Neon database URL is required");
  const sql = neon(url);
  const credentialsFile = ".seed-accounts.local.json";
  const accounts: SeedAccount[] = [
    { role: "admin", email: "admin@robosim.local", password: "admin1234" },
    { role: "normal", email: "normal@robosim.local", password: "normal1234" },
    { role: "premium", email: "premium@robosim.local", password: "premium1234" },
  ];
  writeFileSync(credentialsFile, JSON.stringify(accounts, null, 2) + "\n", { mode: 0o600 });
  const statements = [];
  for (const account of accounts) {
    const passwordHash = await hashPassword(account.password);
    statements.push(sql.query(`INSERT INTO public.app_users(email,password_hash,email_verified_at) VALUES ($1,$2,now()) ON CONFLICT(email) DO UPDATE SET password_hash = EXCLUDED.password_hash, email_verified_at = COALESCE(public.app_users.email_verified_at, now())`, [account.email, passwordHash]));
    statements.push(sql.query(`INSERT INTO public.profiles(id,email,first_name,last_name,role,university,department)
      SELECT id,email,$2,'User',$3,'RoboSim Demo','Robotics' FROM public.app_users WHERE email = $1 ON CONFLICT(id) DO NOTHING`, [account.email, account.role[0].toUpperCase() + account.role.slice(1), account.role]));
    statements.push(sql.query(`INSERT INTO public.session_limits(user_id) SELECT id FROM public.app_users WHERE email = $1 ON CONFLICT(user_id) DO NOTHING`, [account.email]));
    if (account.role === "premium") statements.push(sql.query(`INSERT INTO public.memberships(user_id,plan,started_at,expires_at,is_active)
      SELECT id,'student',now(),now() + interval '30 days',true FROM public.app_users WHERE email = $1
      ON CONFLICT (user_id) WHERE is_active DO NOTHING`, [account.email]));
  }
  await sql.transaction(statements);
  const roles = await sql`SELECT role, count(*)::integer AS count FROM public.profiles GROUP BY role ORDER BY role`;
  console.log("Seed complete:", roles);
  console.log("Login credentials saved in .seed-accounts.local.json (git-ignored). Seed users are email-verified; premium membership lasts 30 days.");
}
main().catch(error => { console.error("Seed failed:", error?.code ?? "Check database connection and migration status"); process.exitCode = 1; });
