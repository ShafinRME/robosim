"use server";

import { createClient } from "@/lib/db/server";
import { redirect } from "next/navigation";
import { query } from "@/lib/db/sql";

const PREMIUM_AMOUNT = 300;
const COFFEE_AMOUNT = 20;

export async function submitPayment(formData: FormData): Promise<{
  success: boolean;
  error?: string;
}> {
  const db = await createClient();

  const {
    data: { user },
  } = await db.auth.getUser();

  if (!user) return { success: false, error: "Not authenticated" };

  // Re-verify role server-side — never trust client
  const { data: profile } = await db
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role === "premium") {
    return { success: false, error: "You already have premium access" };
  }

  const includeCoffee = formData.get("includeCoffee") === "true";
  const bkashNumber = (formData.get("bkashNumber") as string)?.trim();
  const transactionId = (formData.get("transactionId") as string)?.trim();

  // ── Input validation ──────────────────────────────────────────────────────
  if (!bkashNumber || bkashNumber.length < 11) {
    return { success: false, error: "Please enter a valid bKash number" };
  }
  if (!transactionId || transactionId.length < 6) {
    return { success: false, error: "Please enter a valid transaction ID" };
  }
  if (transactionId.length > 100) {
    return { success: false, error: "Transaction ID is too long" };
  }
  if (bkashNumber.length > 20) {
    return { success: false, error: "bKash number is too long" };
  }

  // ── Prevent duplicate pending payments ────────────────────────────────────
  const { data: existing } = await db
    .from("payments")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "pending")
    .single();

  if (existing) {
    return {
      success: false,
      error: "You already have a pending payment awaiting approval",
    };
  }

  // ── Prevent duplicate transaction IDs ─────────────────────────────────────
  // The unique index also enforces this check for concurrent submissions.
  const [duplicateTxn] = await query<{ id: string }>(
    "SELECT id FROM public.payments WHERE lower(transaction_id) = lower($1)",
    [transactionId],
  );

  if (duplicateTxn) {
    return {
      success: false,
      error: "This transaction ID has already been submitted",
    };
  }

  const coffeeAmount = includeCoffee ? COFFEE_AMOUNT : 0;
  const totalAmount = PREMIUM_AMOUNT + coffeeAmount;

  const { error } = await db.from("payments").insert({
    user_id: user.id,
    amount_bdt: totalAmount,
    premium_amount_bdt: PREMIUM_AMOUNT,
    coffee_amount_bdt: coffeeAmount,
    bkash_number: bkashNumber,
    transaction_id: transactionId,
    status: "pending",
    plan: "student",
  });

  if (error) {
    return {
      success: false,
      error: "Failed to submit payment. Please try again.",
    };
  }

  redirect("/payment/success");
}
