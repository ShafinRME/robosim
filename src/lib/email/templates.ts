// Plain HTML email templates. Kept as simple template-literal functions —
// no React Email, no MJML — matching the project's no-extra-dependency style.
// Each function returns { subject, html } so callers just pass the result
// straight into sendEmail().

interface WelcomeEmailParams {
  firstName: string;
}

export function welcomeEmailTemplate({ firstName }: WelcomeEmailParams): {
  subject: string;
  html: string;
} {
  const subject = "Welcome to RoboSim 🦾";
  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #0a0a0a; color: #ffffff;">
      <h1 style="font-size: 20px; margin-bottom: 8px;">Welcome, ${firstName} 👋</h1>
      <p style="font-size: 14px; line-height: 1.6; color: rgba(255,255,255,0.7);">
        Your RoboSim account is ready. RoboSim is a browser-based 6-DOF robot
        arm simulator — no installation needed, straight from your browser.
      </p>
      <p style="font-size: 14px; line-height: 1.6; color: rgba(255,255,255,0.7);">
        You get 45 minutes of free simulation time per session. Want unlimited
        access, all 10 tutorials, and data export? Upgrade to Premium anytime
        from your dashboard.
      </p>
      <a href="https://robosim.vercel.app/dashboard"
         style="display: inline-block; margin-top: 16px; padding: 12px 20px; border-radius: 10px; background: linear-gradient(135deg, #7F77DD, #378ADD); color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 700;">
        Go to Dashboard
      </a>
      <p style="font-size: 12px; color: rgba(255,255,255,0.35); margin-top: 32px;">
        — The RoboSim Team
      </p>
    </div>
  `;
  return { subject, html };
}

interface PaymentConfirmationParams {
  firstName: string;
  isRenewal: boolean;
  expiresAt: string;
  amountPaid: number;
}

export function paymentConfirmationEmailTemplate({
  firstName,
  isRenewal,
  expiresAt,
  amountPaid,
}: PaymentConfirmationParams): { subject: string; html: string } {
  const formattedExpiry = new Date(expiresAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const subject = isRenewal
    ? "Your RoboSim Premium renewal is confirmed ✅"
    : "Welcome to RoboSim Premium ⭐";

  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #0a0a0a; color: #ffffff;">
      <h1 style="font-size: 20px; margin-bottom: 8px;">
        ${isRenewal ? "Renewal confirmed" : "You're Premium now"} 🎉
      </h1>
      <p style="font-size: 14px; line-height: 1.6; color: rgba(255,255,255,0.7);">
        Hi ${firstName}, your payment of ৳${amountPaid} has been approved.
        ${isRenewal ? "Your Premium access has been extended." : "Your account now has full Premium access."}
      </p>
      <div style="background: rgba(29,158,117,0.08); border: 1px solid rgba(29,158,117,0.25); border-radius: 10px; padding: 14px 16px; margin: 20px 0;">
        <div style="font-size: 12px; color: rgba(255,255,255,0.5);">Premium active until</div>
        <div style="font-size: 16px; font-weight: 700; color: #1D9E75;">${formattedExpiry}</div>
      </div>
      <a href="https://robosim.vercel.app/dashboard/premium"
         style="display: inline-block; padding: 12px 20px; border-radius: 10px; background: linear-gradient(135deg, #7F77DD, #378ADD); color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 700;">
        View Dashboard
      </a>
      <p style="font-size: 12px; color: rgba(255,255,255,0.35); margin-top: 32px;">
        — The RoboSim Team
      </p>
    </div>
  `;
  return { subject, html };
}

interface ExpiryWarningParams {
  firstName: string;
  expiresAt: string;
}

export function expiryWarningEmailTemplate({
  firstName,
  expiresAt,
}: ExpiryWarningParams): { subject: string; html: string } {
  const formattedExpiry = new Date(expiresAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const subject = "Your RoboSim Premium expires in 3 days ⚠️";
  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #0a0a0a; color: #ffffff;">
      <h1 style="font-size: 20px; margin-bottom: 8px;">Your Premium is expiring soon</h1>
      <p style="font-size: 14px; line-height: 1.6; color: rgba(255,255,255,0.7);">
        Hi ${firstName}, your RoboSim Premium access expires on
        <strong style="color: #FBBF24;">${formattedExpiry}</strong>.
        Renew now to keep unlimited simulation time, all tutorials, and data export without interruption.
      </p>
      <a href="https://robosim.vercel.app/payment"
         style="display: inline-block; margin-top: 12px; padding: 12px 20px; border-radius: 10px; background: linear-gradient(135deg, #7F77DD, #378ADD); color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 700;">
        Renew Premium
      </a>
      <p style="font-size: 12px; color: rgba(255,255,255,0.35); margin-top: 32px;">
        — The RoboSim Team
      </p>
    </div>
  `;
  return { subject, html };
}

interface AnnouncementEmailParams {
  firstName: string;
  body: string;
}

export function announcementEmailTemplate({
  firstName,
  body,
}: AnnouncementEmailParams): { subject: string; html: string } {
  // Subject is passed separately by the caller (sendAnnouncement already
  // has the admin's subject line) — this only builds the HTML wrapper.
  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #0a0a0a; color: #ffffff;">
      <p style="font-size: 14px; color: rgba(255,255,255,0.6); margin-bottom: 16px;">Hi ${firstName},</p>
      <div style="font-size: 14px; line-height: 1.7; color: rgba(255,255,255,0.85); white-space: pre-wrap;">${body}</div>
      <p style="font-size: 12px; color: rgba(255,255,255,0.35); margin-top: 32px;">
        — The RoboSim Team
      </p>
    </div>
  `;
  return { subject: "", html };
}

// ── Admin notification: new user signup ───────────────────────────────────────

interface AdminNewUserParams {
  firstName: string;
  lastName: string;
  email: string;
  university: string | null;
  department: string | null;
  signedUpAt: string;
}

export function adminNewUserEmailTemplate({
  firstName,
  lastName,
  email,
  university,
  department,
  signedUpAt,
}: AdminNewUserParams): { subject: string; html: string } {
  const subject = `🆕 New RoboSim signup — ${firstName} ${lastName}`;
  const formattedDate = new Date(signedUpAt).toLocaleString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #0a0a0a; color: #ffffff;">
      <div style="display: inline-block; padding: 4px 12px; border-radius: 999px; background: rgba(29,158,117,0.12); border: 1px solid rgba(29,158,117,0.3); margin-bottom: 20px;">
        <span style="font-size: 11px; font-weight: 700; color: #1D9E75; letter-spacing: 1px; text-transform: uppercase;">New User</span>
      </div>
      <h1 style="font-size: 20px; margin-bottom: 20px; color: #fff;">
        ${firstName} ${lastName} just signed up
      </h1>
      <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 16px 20px; margin-bottom: 20px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; font-size: 12px; color: rgba(255,255,255,0.4); width: 120px;">Name</td>
            <td style="padding: 8px 0; font-size: 13px; color: #fff; font-weight: 600;">${firstName} ${lastName}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-size: 12px; color: rgba(255,255,255,0.4);">Email</td>
            <td style="padding: 8px 0; font-size: 13px; color: #378ADD;">${email}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-size: 12px; color: rgba(255,255,255,0.4);">University</td>
            <td style="padding: 8px 0; font-size: 13px; color: rgba(255,255,255,0.75);">${university ?? "—"}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-size: 12px; color: rgba(255,255,255,0.4);">Department</td>
            <td style="padding: 8px 0; font-size: 13px; color: rgba(255,255,255,0.75);">${department ?? "—"}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-size: 12px; color: rgba(255,255,255,0.4);">Signed up</td>
            <td style="padding: 8px 0; font-size: 13px; color: rgba(255,255,255,0.75);">${formattedDate}</td>
          </tr>
        </table>
      </div>
      <a href="https://robosim-bd.vercel.app/dashboard/admin"
         style="display: inline-block; padding: 11px 20px; border-radius: 10px; background: linear-gradient(135deg, #7F77DD, #378ADD); color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 700;">
        View Admin Dashboard
      </a>
      <p style="font-size: 12px; color: rgba(255,255,255,0.35); margin-top: 32px;">
        RoboSim Admin Notifications
      </p>
    </div>
  `;
  return { subject, html };
}

// ── Admin notification: new payment submitted ─────────────────────────────────

interface AdminNewPaymentParams {
  firstName: string;
  lastName: string;
  email: string;
  amountBdt: number;
  transactionId: string;
  bkashNumber: string;
  submittedAt: string;
}

export function adminNewPaymentEmailTemplate({
  firstName,
  lastName,
  email,
  amountBdt,
  transactionId,
  bkashNumber,
  submittedAt,
}: AdminNewPaymentParams): { subject: string; html: string } {
  const subject = `💳 New payment submitted — ${firstName} ${lastName} (৳${amountBdt})`;
  const formattedDate = new Date(submittedAt).toLocaleString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #0a0a0a; color: #ffffff;">
      <div style="display: inline-block; padding: 4px 12px; border-radius: 999px; background: rgba(251,191,36,0.12); border: 1px solid rgba(251,191,36,0.3); margin-bottom: 20px;">
        <span style="font-size: 11px; font-weight: 700; color: #FBBF24; letter-spacing: 1px; text-transform: uppercase;">⚡ Action Required</span>
      </div>
      <h1 style="font-size: 20px; margin-bottom: 8px; color: #fff;">
        New payment needs approval
      </h1>
      <p style="font-size: 14px; color: rgba(255,255,255,0.5); margin-bottom: 20px;">
        ${firstName} ${lastName} has submitted a bKash payment and is waiting for approval.
      </p>
      <div style="background: rgba(251,191,36,0.04); border: 1px solid rgba(251,191,36,0.2); border-radius: 12px; padding: 16px 20px; margin-bottom: 20px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; font-size: 12px; color: rgba(255,255,255,0.4); width: 140px;">Student</td>
            <td style="padding: 8px 0; font-size: 13px; color: #fff; font-weight: 600;">${firstName} ${lastName}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-size: 12px; color: rgba(255,255,255,0.4);">Email</td>
            <td style="padding: 8px 0; font-size: 13px; color: #378ADD;">${email}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-size: 12px; color: rgba(255,255,255,0.4);">Amount</td>
            <td style="padding: 8px 0; font-size: 16px; color: #FBBF24; font-weight: 800;">৳${amountBdt}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-size: 12px; color: rgba(255,255,255,0.4);">Transaction ID</td>
            <td style="padding: 8px 0; font-size: 13px; color: #1D9E75; font-family: monospace; font-weight: 700;">${transactionId}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-size: 12px; color: rgba(255,255,255,0.4);">bKash number</td>
            <td style="padding: 8px 0; font-size: 13px; color: rgba(255,255,255,0.75);">${bkashNumber}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-size: 12px; color: rgba(255,255,255,0.4);">Submitted</td>
            <td style="padding: 8px 0; font-size: 13px; color: rgba(255,255,255,0.75);">${formattedDate}</td>
          </tr>
        </table>
      </div>
      <a href="https://robosim-bd.vercel.app/dashboard/admin"
         style="display: inline-block; padding: 11px 20px; border-radius: 10px; background: linear-gradient(135deg, #FBBF24, #D85A30); color: #0a0a0a; text-decoration: none; font-size: 13px; font-weight: 700;">
        Review Payment →
      </a>
      <p style="font-size: 12px; color: rgba(255,255,255,0.35); margin-top: 32px;">
        RoboSim Admin Notifications
      </p>
    </div>
  `;
  return { subject, html };
}
