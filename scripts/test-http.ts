import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { tokenHash } from "../src/lib/auth/crypto";

async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const base = process.env.TEST_BASE_URL ?? "http://localhost:3001";
  const sql = neon(process.env.DATABASE_URL!);
  const accounts: { role: string; email: string; password: string }[] = JSON.parse(readFileSync(".seed-accounts.local.json", "utf8"));
  const fetchPage = (path: string, cookie?: string) => fetch(`${base}${path}`, { redirect: "manual", headers: cookie ? { cookie } : {} });
  let checks = 0;
  const check = (condition: unknown, message: string) => { assert.ok(condition, message); checks++; };
  for (const path of ["/landing", "/auth/login", "/auth/signup", "/auth/forgot-password", "/auth/reset-password"]) check((await fetchPage(path)).status === 200, `Public page ${path}`);
  check((await fetchPage("/dashboard")).headers.get("location")?.endsWith("/auth/login"), "Anonymous dashboard redirects");
  check((await fetchPage("/simulation")).headers.get("location")?.endsWith("/auth/login"), "Anonymous simulator redirects");
  check((await fetchPage("/api/cron/expiry-warning")).status === 401, "Cron requires authorization");
  check((await fetchPage("/api/certificate")).status === 401, "Certificate requires authentication");
  const html = await (await fetchPage("/auth/login")).text();
  const action = html.match(/name="(\$ACTION_ID_[^"]+)"/)?.[1];
  check(action, "Login form exposes a server action");
  for (const account of accounts) {
    const form = new FormData(); form.set(action!, ""); form.set("email", account.email); form.set("password", account.password);
    const response = await fetch(`${base}/auth/login`, { method: "POST", body: form, headers: { origin: base }, redirect: "manual" });
    check(response.status === 303, `${account.role} login submits`);
    check(response.headers.get("location")?.endsWith("/landing"), `${account.role} login succeeds`);
    const setCookie = response.headers.getSetCookie().find(value => value.startsWith("robosim_session="));
    check(setCookie?.includes("HttpOnly") && setCookie?.includes("SameSite=lax"), "Session cookie is HttpOnly and SameSite");
    const cookie = setCookie!.split(";")[0];
    const rawToken = cookie.slice("robosim_session=".length);
    try {
      const dashboard = account.role === "normal" ? "/dashboard" : `/dashboard/${account.role}`;
      const page = await fetchPage(dashboard, cookie);
      check(page.status === 200, `${account.role} dashboard renders`);
      const content = await page.text();
      check(content.includes(account.role === "normal" ? "Dashboard" : `${account.role[0].toUpperCase() + account.role.slice(1)} Dashboard`), `${account.role} dashboard contains expected heading`);
      check(!content.includes("Database operation failed") && !content.includes('"digest"'), "Dashboard has no server render error");
      check((await fetchPage("/simulation", cookie)).status === 200, `${account.role} simulator loads`);
      check((await fetchPage("/tutorials", cookie)).status === 200, `${account.role} tutorials load`);
      check((await fetchPage("/auth/login", cookie)).headers.get("location")?.endsWith("/landing"), "Authenticated login redirects");
      if (account.role !== "admin") check((await fetchPage("/dashboard/admin", cookie)).headers.get("location")?.endsWith("/dashboard"), "Non-admin blocked from admin dashboard");
      if (account.role === "normal") {
        check((await fetchPage("/dashboard/premium", cookie)).headers.get("location")?.endsWith("/dashboard"), "Normal user blocked from premium dashboard");
        check((await fetchPage("/payment", cookie)).status === 200, "Normal user payment page loads");
      }
    } finally {
      await sql`DELETE FROM public.auth_sessions WHERE token_hash = ${tokenHash(rawToken)}`;
    }
    check((await fetchPage("/dashboard", cookie)).headers.get("location")?.endsWith("/auth/login"), "Revoked cookie cannot access protected routes");
  }
  console.log(`PASS: ${checks} HTTP checks (real login forms, cookies, dashboards, simulator, tutorials, route guards).`);
}
main().catch(error => { console.error(error instanceof assert.AssertionError ? error.message : "HTTP verification failed"); process.exitCode = 1; });
