"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  getUserPaymentHistory,
  type UserPaymentRow,
  type MembershipInfo,
} from "@/app/actions/premium";

const STATUS_COLORS = {
  pending: "#FBBF24",
  approved: "#1D9E75",
  rejected: "#EF4444",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function PaymentHistoryCard() {
  const [payments, setPayments] = useState<UserPaymentRow[]>([]);
  const [membership, setMembership] = useState<MembershipInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getUserPaymentHistory().then((res) => {
      if (res.success) {
        setPayments(res.payments ?? []);
        setMembership(res.membership ?? null);
      }
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div
        style={{
          background: "rgba(255,255,255,0.02)",
          border: "1px solid rgba(255,255,255,0.07)",
          borderRadius: 16,
          padding: "24px",
        }}
      >
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.3)" }}>
          Loading...
        </p>
      </div>
    );
  }

  // The earliest APPROVED payment is the original purchase — every other
  // approved payment after it is a renewal. Computed client-side from data
  // we already have; no new backend field needed.
  const firstApprovedId = [...payments]
    .filter((p) => p.status === "approved")
    .sort(
      (a, b) =>
        new Date(a.submitted_at).getTime() - new Date(b.submitted_at).getTime(),
    )[0]?.id;

  return (
    <div
      style={{
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.07)",
        borderRadius: 16,
        padding: "24px",
      }}
    >
      <h3
        style={{
          fontSize: 15,
          fontWeight: 700,
          color: "#fff",
          margin: "0 0 16px",
        }}
      >
        💳 Payment & Membership
      </h3>

      {/* Membership validity */}
      {membership && (
        <div
          style={{
            background:
              membership.daysRemaining > 7
                ? "rgba(29,158,117,0.08)"
                : "rgba(239,68,68,0.08)",
            border: `1px solid ${membership.daysRemaining > 7 ? "rgba(29,158,117,0.25)" : "rgba(239,68,68,0.25)"}`,
            borderRadius: 12,
            padding: "14px 16px",
            marginBottom: 16,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 12,
                color: "rgba(255,255,255,0.5)",
                marginBottom: 2,
              }}
            >
              Premium Active Until
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>
              {formatDate(membership.expires_at)}
            </div>
          </div>
          <div
            style={{
              fontSize: 20,
              fontWeight: 800,
              color: membership.daysRemaining > 7 ? "#1D9E75" : "#EF4444",
            }}
          >
            {membership.daysRemaining}d left
          </div>
        </div>
      )}

      {/* Renew CTA if expired or expiring soon */}
      {membership && membership.daysRemaining <= 7 && (
        <Link
          href="/payment"
          style={{
            display: "block",
            padding: "10px 0",
            borderRadius: 9,
            background: "linear-gradient(135deg, #7F77DD, #378ADD)",
            color: "#fff",
            fontSize: 13,
            fontWeight: 700,
            textDecoration: "none",
            textAlign: "center",
            marginBottom: 16,
          }}
        >
          {membership.daysRemaining === 0
            ? "⚡ Renew Premium"
            : "⚡ Renew Soon"}
        </Link>
      )}

      {/* Payment history */}
      {payments.length === 0 ? (
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>
          No payments yet.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {payments.map((p) => (
            <div
              key={p.id}
              style={{
                padding: "12px 14px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.015)",
                border: "1px solid rgba(255,255,255,0.05)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>
                  ৳{p.amount_bdt}
                  {p.coffee_amount_bdt > 0 && (
                    <span
                      style={{ fontSize: 11, color: "#D85A30", marginLeft: 6 }}
                    >
                      (incl. ৳{p.coffee_amount_bdt} ☕)
                    </span>
                  )}
                  {p.status === "approved" &&
                    firstApprovedId &&
                    p.id !== firstApprovedId && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          color: "#7F77DD",
                          background: "rgba(127,119,221,0.12)",
                          borderRadius: 5,
                          padding: "2px 6px",
                          marginLeft: 8,
                          textTransform: "uppercase",
                          letterSpacing: 0.4,
                        }}
                      >
                        Renewal
                      </span>
                    )}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: STATUS_COLORS[p.status],
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                  }}
                >
                  {p.status}
                </span>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 6,
                  fontSize: 11,
                  color: "rgba(255,255,255,0.4)",
                }}
              >
                <div>From: {p.bkash_number}</div>
                <div>Txn: {p.transaction_id}</div>
                <div>Submitted: {formatDate(p.submitted_at)}</div>
                {p.reviewed_at && (
                  <div>Reviewed: {formatDate(p.reviewed_at)}</div>
                )}
              </div>
              {p.rejection_reason && (
                <div style={{ fontSize: 11, color: "#EF4444", marginTop: 6 }}>
                  Reason: {p.rejection_reason}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
