"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

const PREMIUM_AMOUNT = 300;
const COFFEE_AMOUNT = 20;

export async function submitPayment(formData: FormData): Promise<{
  success: boolean;
  error?: string;
}> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false, error: "Not authenticated" };

  // Re-verify role server-side — never trust client
  const { data: profile } = await supabase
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
  const { data: existing } = await supabase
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
  // 🔒 Uses service client to check across ALL users — prevents someone
  // reusing another person's transaction ID to fraudulently get premium.
  const { createClient: createServiceClient } =
    await import("@supabase/supabase-js");
  const adminClient = createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
  );

  const { data: duplicateTxn } = await adminClient
    .from("payments")
    .select("id")
    .eq("transaction_id", transactionId)
    .single();

  if (duplicateTxn) {
    return {
      success: false,
      error: "This transaction ID has already been submitted",
    };
  }

  const coffeeAmount = includeCoffee ? COFFEE_AMOUNT : 0;
  const totalAmount = PREMIUM_AMOUNT + coffeeAmount;

  const { error } = await supabase.from("payments").insert({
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
