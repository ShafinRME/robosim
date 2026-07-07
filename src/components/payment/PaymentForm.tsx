"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { submitPayment } from "@/app/actions/payment";

const PREMIUM_AMOUNT = 300;
const COFFEE_AMOUNT = 20;
const BKASH_NUMBER = "+8801977840087";

interface PaymentFormProps {
  firstName: string;
  hasPendingPayment: boolean;
  pendingSubmittedAt: string | null;
  isRenewal: boolean;
  currentExpiresAt: string | null;
}

export default function PaymentForm({
  firstName,
  hasPendingPayment,
  pendingSubmittedAt,
  isRenewal,
  currentExpiresAt,
}: PaymentFormProps) {
  const [includeCoffee, setIncludeCoffee] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<"pricing" | "payment">("pricing");

  const totalAmount = PREMIUM_AMOUNT + (includeCoffee ? COFFEE_AMOUNT : 0);

  // ── Already pending ────────────────────────────────────────────────────────
  if (hasPendingPayment) {
    return (
      <div
        style={{
          width: "100%",
          maxWidth: 480,
          background: "rgba(251,191,36,0.06)",
          border: "1px solid rgba(251,191,36,0.25)",
          borderRadius: 20,
          padding: "40px 36px",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 40, marginBottom: 16 }}>⏳</div>
        <h2
          style={{
            fontSize: 20,
            fontWeight: 800,
            color: "#fff",
            marginBottom: 12,
          }}
        >
          Payment Under Review
        </h2>
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.5)",
            lineHeight: 1.7,
            marginBottom: 8,
          }}
        >
          Your payment was submitted on{" "}
          {pendingSubmittedAt
            ? new Date(pendingSubmittedAt).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })
            : "recently"}{" "}
          and is awaiting admin approval.
        </p>
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.35)" }}>
          You`&apos;`ll receive premium access once your transaction is
          verified.
        </p>
      </div>
    );
  }

  // ── Step 1: Pricing ────────────────────────────────────────────────────────
  if (step === "pricing") {
    return (
      <div
        style={{
          width: "100%",
          maxWidth: 480,
          background: "rgba(10,10,10,0.82)",
          backdropFilter: "blur(20px)",
          border: "1px solid rgba(127,119,221,0.25)",
          borderRadius: 20,
          padding: "40px 36px",
        }}
      >
        <h2
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: "#fff",
            marginBottom: 6,
          }}
        >
          {isRenewal ? "Renew Premium" : "Upgrade to Premium"}
        </h2>
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.45)",
            marginBottom: isRenewal ? 12 : 28,
          }}
        >
          {isRenewal
            ? `Hi ${firstName} — extend your unlimited access, tutorials, and data export for another month.`
            : `Hi ${firstName} — unlock unlimited simulation time, all 10 tutorials, and data export for one month.`}
        </p>

        {isRenewal && currentExpiresAt && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "12px 14px",
              borderRadius: 10,
              background: "rgba(29,158,117,0.08)",
              border: "1px solid rgba(29,158,117,0.25)",
              marginBottom: 24,
              fontSize: 12,
            }}
          >
            <span style={{ color: "rgba(255,255,255,0.5)" }}>
              Current membership{" "}
              {new Date(currentExpiresAt) > new Date() ? "expires" : "expired"}
            </span>
            <span style={{ fontWeight: 700, color: "#1D9E75" }}>
              {new Date(currentExpiresAt).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </div>
        )}

        {/* Premium plan card */}
        <div
          style={{
            background: "rgba(127,119,221,0.08)",
            border: "1px solid rgba(127,119,221,0.25)",
            borderRadius: 14,
            padding: "20px",
            marginBottom: 16,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <span style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>
              ⭐ Premium — 1 Month
            </span>
            <span style={{ fontSize: 22, fontWeight: 800, color: "#7F77DD" }}>
              ৳{PREMIUM_AMOUNT}
            </span>
          </div>
          {[
            "Unlimited simulation time",
            "All 10 tutorials + capstone",
            "All data export features",
            "Completion certificate PDF",
          ].map((f) => (
            <div
              key={f}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 8,
                fontSize: 13,
                color: "rgba(255,255,255,0.6)",
              }}
            >
              <span style={{ color: "#1D9E75" }}>✓</span> {f}
            </div>
          ))}
        </div>

        {/* Coffee tip toggle */}
        <div
          onClick={() => setIncludeCoffee((v) => !v)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 16px",
            borderRadius: 12,
            border: `1px solid ${includeCoffee ? "rgba(216,90,48,0.4)" : "rgba(255,255,255,0.1)"}`,
            background: includeCoffee
              ? "rgba(216,90,48,0.08)"
              : "rgba(255,255,255,0.02)",
            cursor: "pointer",
            marginBottom: 24,
            transition: "all 0.2s ease",
          }}
        >
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#fff" }}>
              ☕ Buy me a coffee
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
              Optional tip to support RoboSim development
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                fontSize: 14,
                fontWeight: 700,
                color: includeCoffee ? "#D85A30" : "rgba(255,255,255,0.3)",
              }}
            >
              +৳{COFFEE_AMOUNT}
            </span>
            <div
              style={{
                width: 36,
                height: 20,
                borderRadius: 10,
                background: includeCoffee ? "#D85A30" : "rgba(255,255,255,0.1)",
                position: "relative",
                transition: "background 0.2s ease",
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 2,
                  left: includeCoffee ? 18 : 2,
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  background: "#fff",
                  transition: "left 0.2s ease",
                }}
              />
            </div>
          </div>
        </div>

        {/* Total */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "14px 0",
            borderTop: "1px solid rgba(255,255,255,0.07)",
            marginBottom: 20,
          }}
        >
          <span style={{ fontSize: 14, color: "rgba(255,255,255,0.5)" }}>
            Total
          </span>
          <span style={{ fontSize: 26, fontWeight: 800, color: "#fff" }}>
            ৳{totalAmount}
          </span>
        </div>

        <button
          onClick={() => setStep("payment")}
          style={{
            width: "100%",
            padding: "13px 0",
            borderRadius: 10,
            border: "none",
            background: "linear-gradient(135deg, #7F77DD, #378ADD)",
            color: "#fff",
            fontSize: 14,
            fontWeight: 700,
            cursor: "pointer",
            boxShadow: "0 0 24px rgba(127,119,221,0.3)",
          }}
        >
          Proceed to Pay ৳{totalAmount}
        </button>
      </div>
    );
  }

  // ── Step 2: Payment (QR + transaction submission) ─────────────────────────
  const handleSubmit = (formData: FormData) => {
    setError(null);
    formData.set("includeCoffee", String(includeCoffee));
    startTransition(async () => {
      const res = await submitPayment(formData);
      if (!res.success) {
        setError(res.error ?? "Something went wrong");
      }
    });
  };

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 520,
        background: "rgba(10,10,10,0.82)",
        backdropFilter: "blur(20px)",
        border: "1px solid rgba(127,119,221,0.25)",
        borderRadius: 20,
        padding: "40px 36px",
      }}
    >
      <button
        onClick={() => setStep("pricing")}
        style={{
          background: "none",
          border: "none",
          color: "rgba(255,255,255,0.4)",
          fontSize: 13,
          cursor: "pointer",
          marginBottom: 20,
          padding: 0,
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        ← Back
      </button>

      <h2
        style={{
          fontSize: 20,
          fontWeight: 800,
          color: "#fff",
          marginBottom: 6,
        }}
      >
        Pay via bKash
      </h2>
      <p
        style={{
          fontSize: 13,
          color: "rgba(255,255,255,0.45)",
          marginBottom: 24,
        }}
      >
        Send exactly <strong style={{ color: "#fff" }}>৳{totalAmount}</strong>{" "}
        to the number below, then enter your transaction ID.
      </p>

      {/* Amount breakdown */}
      <div
        style={{
          background: "rgba(255,255,255,0.02)",
          border: "1px solid rgba(255,255,255,0.07)",
          borderRadius: 12,
          padding: "14px 16px",
          marginBottom: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: includeCoffee ? 8 : 0,
          }}
        >
          <span style={{ fontSize: 13, color: "rgba(255,255,255,0.5)" }}>
            Premium (1 month)
          </span>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#7F77DD" }}>
            ৳{PREMIUM_AMOUNT}
          </span>
        </div>
        {includeCoffee && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span style={{ fontSize: 13, color: "rgba(255,255,255,0.5)" }}>
              ☕ Coffee tip
            </span>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#D85A30" }}>
              ৳{COFFEE_AMOUNT}
            </span>
          </div>
        )}
        {includeCoffee && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              paddingTop: 8,
              borderTop: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>
              Total
            </span>
            <span style={{ fontSize: 15, fontWeight: 800, color: "#fff" }}>
              ৳{totalAmount}
            </span>
          </div>
        )}
      </div>

      {/* QR Code + bKash number */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          padding: "20px",
          background: "#fff",
          borderRadius: 16,
          marginBottom: 20,
        }}
      >
        <Image
          src="/bkash-qr.png"
          alt="bKash QR Code"
          width={200}
          height={200}
          style={{ borderRadius: 8 }}
        />
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 11, color: "#555", marginBottom: 4 }}>
            Pay to this number via bKash Personal/Agent app
          </div>
          <div
            style={{
              fontSize: 18,
              fontWeight: 800,
              color: "#E2136E",
              letterSpacing: 1,
            }}
          >
            {BKASH_NUMBER}
          </div>
        </div>
      </div>

      {/* Transaction form */}
      <form
        action={handleSubmit}
        style={{ display: "flex", flexDirection: "column", gap: 12 }}
      >
        <div>
          <label
            style={{
              fontSize: 12,
              color: "rgba(255,255,255,0.55)",
              display: "block",
              marginBottom: 6,
            }}
          >
            Your bKash Number (that you paid from)
          </label>
          <input
            name="bkashNumber"
            placeholder="e.g. 01XXXXXXXXX"
            required
            maxLength={20}
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: 9,
              border: "1px solid rgba(127,119,221,0.25)",
              background: "rgba(255,255,255,0.03)",
              color: "#fff",
              fontSize: 13,
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        </div>

        <div>
          <label
            style={{
              fontSize: 12,
              color: "rgba(255,255,255,0.55)",
              display: "block",
              marginBottom: 6,
            }}
          >
            bKash Transaction ID
          </label>
          <input
            name="transactionId"
            placeholder="e.g. ABC1234567"
            required
            maxLength={100}
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: 9,
              border: "1px solid rgba(127,119,221,0.25)",
              background: "rgba(255,255,255,0.03)",
              color: "#fff",
              fontSize: 13,
              outline: "none",
              boxSizing: "border-box",
            }}
          />
        </div>

        {error && (
          <div
            style={{
              fontSize: 12,
              color: "#EF4444",
              background: "rgba(239,68,68,0.08)",
              border: "1px solid rgba(239,68,68,0.25)",
              borderRadius: 8,
              padding: "8px 12px",
            }}
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isPending}
          style={{
            marginTop: 4,
            padding: "13px 0",
            borderRadius: 10,
            border: "none",
            background: "linear-gradient(135deg, #E2136E, #c00f5a)",
            color: "#fff",
            fontSize: 14,
            fontWeight: 700,
            cursor: isPending ? "not-allowed" : "pointer",
            opacity: isPending ? 0.6 : 1,
          }}
        >
          {isPending ? "Submitting..." : "Submit for Approval"}
        </button>

        <p
          style={{
            fontSize: 11,
            color: "rgba(255,255,255,0.3)",
            textAlign: "center",
          }}
        >
          Your payment will be verified manually within 24 hours. Premium access
          activates immediately upon approval.
        </p>
      </form>
    </div>
  );
}
