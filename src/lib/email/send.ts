import "server-only";
import { getResendClient } from "./resend";

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

interface SendEmailResult {
  success: boolean;
  error?: string;
}

// Centralized email sender. Every call site in the app (signup, payment
// approval, expiry cron, admin announcements) goes through this — never
// calls Resend directly. Deliberately swallows and logs errors instead of
// throwing, because an email failure should never crash the server action
// that triggered it (e.g. a failed welcome email must not block signup).
// PRE-DEPLOY BLOCKER: EMAIL_FROM currently points at Resend's shared
// sandbox domain, which only reliably delivers to the account owner's own
// verified email. Before real student signups depend on welcome/payment/
// expiry emails, a real custom domain must be purchased, verified in the
// Resend dashboard (DKIM/TXT records), and EMAIL_FROM updated in Vercel's
// production env — no code change needed beyond that.
export async function sendEmail({
  to,
  subject,
  html,
}: SendEmailParams): Promise<SendEmailResult> {
  const from = process.env.EMAIL_FROM;

  if (!from) {
    console.error("[EMAIL] EMAIL_FROM is not set — skipping send");
    return { success: false, error: "EMAIL_FROM is not configured" };
  }

  try {
    const resend = getResendClient();
    const { error } = await resend.emails.send({
      from,
      to,
      subject,
      html,
    });

    if (error) {
      console.error("[EMAIL] Resend API error:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err) {
    console.error("[EMAIL] Failed to send:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown email error",
    };
  }
}
