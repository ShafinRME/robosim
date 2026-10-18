import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { authenticate, consumeAttempt, createResetToken, expireMembership, findSession, registerAccount, resetAccountPassword, revokeSession, verifyEmail } from "../src/lib/auth/core";
import { tokenHash } from "../src/lib/auth/crypto";
import { scopedDatabase } from "../src/lib/db/query";
import { query } from "../src/lib/db/sql";

async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const accounts: { role: string; email: string; password: string }[] = JSON.parse(readFileSync(".seed-accounts.local.json", "utf8"));
  const temporaryEmails: string[] = [];
  const tokens: string[] = [];
  const run = randomUUID();
  const rateKey = `test:${run}`;
  const service = scopedDatabase({ userId: null, service: true });
  const anonymous = scopedDatabase({ userId: null });
  let checks = 0;
  const check = (value: unknown, message: string) => { assert.ok(value, message); checks++; };
  try {
    for (const account of accounts) {
      const token = await authenticate(account.email, account.password);
      check(token, `${account.role} can log in`); tokens.push(token!);
      const user = await findSession(token!);
      check(user?.role === account.role, `${account.role} has expected role`);
      check(await authenticate(account.email, "IncorrectPassword!") === null, "Wrong password rejected");
      if (account.role === "premium") check(!await expireMembership(user!.id), "Seed premium membership is active");
      await revokeSession(token!);
      check(await findSession(token!) === null, "Logout revokes session");
    }
    check(await findSession("forged-token") === null, "Forged token rejected");
    const users = [];
    for (const suffix of ["a", "b"]) {
      const email = `migration-test-${run}-${suffix}@example.invalid`;
      temporaryEmails.push(email);
      const verification = await registerAccount({ email, password: "TestPassword-123!", firstName: suffix, lastName: "Test", university: "Test", department: "Robotics" });
      check(await authenticate(email, "TestPassword-123!") === null, "Unverified account cannot log in");
      check(await verifyEmail(verification), "Verification works");
      check(!await verifyEmail(verification), "Verification token is single-use");
      const token = await authenticate(email, "TestPassword-123!"); check(token, "Verified account can log in"); tokens.push(token!);
      users.push((await findSession(token!))!);
    }
    const [a, b] = users;
    const own = scopedDatabase({ userId: a.id });
    const other = scopedDatabase({ userId: b.id });
    check((await own.from("profiles").select("*")).data?.length === 1, "Profile reads are scoped without caller filters");
    check((await own.from("profiles").select("*").eq("id", b.id)).data?.length === 0, "Another profile is hidden");
    check(!!(await own.from("profiles").update({ role: "admin" }).eq("id", a.id)).error, "Role escalation is denied");
    check(!!(await anonymous.from("profiles").select("*")).error, "Anonymous profile access is denied");
    const design = await own.from("robot_designs").insert({ user_id: a.id, name: "Test design", description: "Temporary test", dh_parameters: [{ a: 1, d: 2 }], benchmark_results: { ik: { successRate: 80 } } }).select("*").single();
    check(!design.error && !!design.data, "Design insert returns a row");
    check(Array.isArray(design.data?.dh_parameters), "JSON arrays round-trip");
    check(typeof design.data?.created_at === "string", "Timestamps are serialized");
    check((await other.from("robot_designs").select("*").eq("id", design.data!.id)).data?.length === 0, "Other users cannot read designs");
    check((await other.from("robot_designs").update({ name: "stolen" }).eq("id", design.data!.id)).data?.length === 0, "Other users cannot modify designs");
    check(!!(await other.from("robot_designs").insert({ user_id: a.id, name: "forged" })).error, "Forged ownership is denied");
    check(!(await own.from("robot_designs").update({ name: "Updated" }).eq("id", design.data!.id)).error, "Owner can update design");
    const count = await own.from("robot_designs").select("id", { count: "exact", head: true });
    check(count.count === 1 && count.data === null, "Head count returns no data");
    const page = await own.from("robot_designs").select("id", { count: "exact" }).order("created_at", { ascending: false }).range(1, 2);
    check(page.count === 1 && page.data?.length === 0, "Pagination preserves total count for empty pages");
    const tutorial = await own.from("tutorial_progress").insert({ user_id: a.id, tutorial_number: 1, answers: { one: "a" } }).select("*").single();
    check(!tutorial.error && !!tutorial.data, "Tutorial progress persists");
    check(!(await own.from("tutorial_progress").update({ completed_at: new Date().toISOString(), score: 100 }).eq("id", tutorial.data!.id)).error, "Tutorial completion persists");
    check((await own.from("tutorial_progress").select("id").not("completed_at", "is", null)).data?.length === 1, "Non-null filter works");
    const review = await own.from("reviews").insert({ user_id: a.id, rating: 5, text: "Temporary migration review", is_approved: false }).select("*").single();
    check(!review.error && !!review.data, "Review submission succeeds");
    check((await anonymous.from("reviews").select("id").eq("id", review.data!.id)).data?.length === 0, "Pending reviews are private");
    await service.from("reviews").update({ is_approved: true }).eq("id", review.data!.id);
    const joined = await anonymous.from("reviews").select("id, profiles ( first_name, university )").eq("id", review.data!.id).single();
    check(joined.data?.profiles?.first_name === "a", "Public review relationship resolves");
    check(!!(await anonymous.from("reviews").select("id, profiles ( email )")).error, "Public joins cannot disclose emails");
    const maliciousSearch = await service.from("profiles").select("id").searchProfiles("'; DROP TABLE profiles; --");
    check(!maliciousSearch.error && maliciousSearch.data?.length === 0, "Search values remain SQL parameters");
    const payment = await own.from("payments").insert({ user_id: a.id, amount_bdt: 300, premium_amount_bdt: 300, coffee_amount_bdt: 0, bkash_number: "01700000000", transaction_id: `TEST-${run}`, status: "pending" }).select("id").single();
    check(!payment.error, "Payment submission succeeds");
    const duplicate = await other.from("payments").insert({ user_id: b.id, amount_bdt: 300, bkash_number: "01700000000", transaction_id: `test-${run}`, status: "pending" });
    check(duplicate.error?.code === "23505", "Duplicate transaction IDs are rejected across users");
    check(!!(await own.from("payments").update({ status: "approved" }).eq("id", payment.data!.id)).error, "User cannot approve own payment");
    check(!(await anonymous.from("feedback").insert({ user_id: null, name: "Test", email: temporaryEmails[0], message: "Temporary migration feedback", category: "general" })).error, "Anonymous feedback succeeds");
    check((await anonymous.from("feedback").select("id", { count: "exact", head: true }).eq("email", temporaryEmails[0])).count === 1, "Anonymous feedback rate count works");
    check(!!(await anonymous.from("feedback").select("*")).error, "Feedback inbox is private");
    const reset = await createResetToken(a.email); check(reset, "Reset token issued");
    check(await resetAccountPassword(reset!, "ChangedPassword-456!"), "Password reset succeeds");
    check(!await resetAccountPassword(reset!, "AnotherPassword-789!"), "Reset token is single-use");
    check(await findSession(tokens[3]) === null, "Reset invalidates existing sessions");
    check(await authenticate(a.email, "TestPassword-123!") === null, "Old password no longer works");
    const updatedToken = await authenticate(a.email, "ChangedPassword-456!"); check(updatedToken, "New password works"); tokens.push(updatedToken!);
    const expired = await createResetToken(a.email);
    await query("UPDATE public.auth_tokens SET expires_at = now() - interval '1 minute' WHERE token_hash = $1", [tokenHash(expired!)]);
    check(!await resetAccountPassword(expired!, "RejectedPassword-123!"), "Expired reset rejected");
    check(await consumeAttempt(rateKey, 1), "First auth attempt allowed");
    check(!await consumeAttempt(rateKey, 1), "Excess auth attempts rejected");
    await query("UPDATE public.profiles SET role = 'premium' WHERE id = $1", [a.id]);
    await query("INSERT INTO public.memberships(user_id,started_at,expires_at) VALUES ($1,now() - interval '2 days',now() - interval '1 day')", [a.id]);
    check(await expireMembership(a.id), "Expired premium membership downgrades");
    const [downgraded] = await query<{ role: string }>("SELECT role FROM public.profiles WHERE id = $1", [a.id]);
    check(downgraded.role === "normal", "Downgrade persisted");
    const [roleCount] = await query<{ count: number }>("SELECT count(*)::integer AS count FROM public.profiles WHERE email IN ('admin@robosim.local','normal@robosim.local','premium@robosim.local')");
    check(roleCount.count === 3, "Exactly three seed accounts remain");
    console.log(`PASS: ${checks} Neon integration checks (seed logins, auth lifecycle, isolation, joins, JSON, pagination, payment uniqueness, membership expiry).`);
  } finally {
    for (const token of tokens) await revokeSession(token);
    for (const email of temporaryEmails) {
      await query("DELETE FROM public.feedback WHERE email = $1", [email]);
      await query("DELETE FROM public.app_users WHERE email = $1", [email]);
    }
    await query("DELETE FROM public.auth_rate_limits WHERE key_hash = $1", [tokenHash(rateKey)]);
  }
}
main().catch(error => { console.error(error instanceof assert.AssertionError ? error.message : "Database integration test failed; check the safe query error above."); process.exitCode = 1; });
