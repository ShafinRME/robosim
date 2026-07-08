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
