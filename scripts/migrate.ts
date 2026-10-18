import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";

async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url || !new URL(url).hostname.endsWith(".neon.tech")) throw new Error("A Neon PostgreSQL connection string is required");
  const sql = neon(url);
  const [connection] = await sql`SELECT current_setting('server_version') AS version`;
  console.log(`Connected to Neon PostgreSQL ${connection.version}`);
  const existing = await sql`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`;
  const names = existing.map(row => row.tablename);
  if (!names.includes("app_migrations") && names.some(name => ["app_users", "profiles", "auth_sessions", "auth_tokens", "auth_rate_limits", "session_limits", "simulation_sessions", "tutorial_progress", "robot_designs", "payments", "memberships", "reviews", "feedback", "test_submissions"].includes(name))) {
    throw new Error("Existing application tables found without migration history. Refusing to overwrite them.");
  }
  await sql`CREATE TABLE IF NOT EXISTS public.app_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`;
  const source = readFileSync("database/001_initial.sql", "utf8").replace(/\r\n/g, "\n");
  const checksum = createHash("sha256").update(source).digest("hex");
  const [applied] = await sql`SELECT checksum FROM public.app_migrations WHERE name = '001_initial'`;
  if (applied) {
    if (applied.checksum !== checksum) throw new Error("Applied migration was modified. Add a new migration instead.");
    console.log("Schema is already up to date."); return;
  }
  const statements = source.split(";").map(s => s.trim()).filter(Boolean);
  await sql.transaction([
    ...statements.map(statement => sql.query(statement)),
    sql.query("INSERT INTO public.app_migrations(name, checksum) VALUES ('001_initial', $1)", [checksum]),
  ]);
  console.log("Applied 001_initial. Fresh application schema created; no Supabase data imported.");
}
main().catch(error => {
  console.error("Migration failed:", error?.code ?? (error instanceof Error && !error.message.includes("://") ? error.message : "Check database connectivity"));
  process.exitCode = 1;
});
