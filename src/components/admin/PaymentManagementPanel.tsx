"use client";

import { useState, useEffect, useTransition } from "react";
import {
  getAdminPayments,
  approvePayment,
  rejectPayment,
  type PaymentRow,
  type PaymentSummary,
} from "@/app/actions/admin";

const STATUS_COLORS = {
  pending: {
    color: "#FBBF24",
    bg: "rgba(251,191,36,0.12)",
    border: "rgba(251,191,36,0.3)",
  },
  approved: {
    color: "#1D9E75",
    bg: "rgba(29,158,117,0.12)",
    border: "rgba(29,158,117,0.3)",
  },
  rejected: {
    color: "#EF4444",
    bg: "rgba(239,68,68,0.12)",
    border: "rgba(239,68,68,0.3)",
  },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function PaymentManagementPanel() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [summary, setSummary] = useState<PaymentSummary | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<
    "pending" | "approved" | "rejected" | "all"
  >("pending");
  const [isPending, startTransition] = useTransition();
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(totalCount / 20));

  const load = (targetPage: number, targetStatus: typeof statusFilter) => {
    startTransition(async () => {
      const res = await getAdminPayments(targetStatus, targetPage);
      if (res.authorized) {
        setPayments(res.payments ?? []);
        setTotalCount(res.totalCount ?? 0);
        setSummary(res.summary ?? null);
      }
    });
  };

  useEffect(() => {
    load(1, "pending");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterChange = (f: typeof statusFilter) => {
    setStatusFilter(f);
    setPage(1);
    load(1, f);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    load(newPage, statusFilter);
  };

  const handleApprove = (paymentId: string) => {
    setActionError(null);
    setProcessingId(paymentId);
    startTransition(async () => {
      const res = await approvePayment(paymentId);
      if (!res.success) {
        setActionError(res.error ?? "Failed to approve");
      } else {
        load(page, statusFilter);
      }
      setProcessingId(null);
    });
  };

  const handleReject = (paymentId: string) => {
    if (!rejectReason.trim()) {
      setActionError("Please enter a rejection reason");
      return;
    }
    setActionError(null);
    setProcessingId(paymentId);
    startTransition(async () => {
      const res = await rejectPayment(paymentId, rejectReason);
      if (!res.success) {
        setActionError(res.error ?? "Failed to reject");
      } else {
        setRejectingId(null);
        setRejectReason("");
        load(page, statusFilter);
      }
      setProcessingId(null);
    });
  };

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
          margin: "0 0 20px",
        }}
      >
        💳 Payment Management
      </h3>

      {/* Revenue summary */}
      {summary && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 12,
            marginBottom: 20,
          }}
        >
          {[
            {
              label: "Premium Revenue",
              value: `৳${summary.totalPremiumRevenue}`,
              color: "#7F77DD",
            },
            {
              label: "Coffee Tips",
              value: `৳${summary.totalCoffeeRevenue}`,
              color: "#D85A30",
            },
            {
              label: "Total Earned",
              value: `৳${summary.totalPremiumRevenue + summary.totalCoffeeRevenue}`,
              color: "#1D9E75",
            },
            {
              label: "Pending Approvals",
              value: summary.pendingCount.toString(),
              color: "#FBBF24",
            },
          ].map((s) => (
            <div
              key={s.label}
              style={{
                background: `${s.color}08`,
                border: `1px solid ${s.color}25`,
                borderRadius: 12,
                padding: "14px 16px",
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: "rgba(255,255,255,0.4)",
                  marginBottom: 4,
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                }}
              >
                {s.label}
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>
                {s.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filter tabs */}
      <div
        style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}
      >
        {(["pending", "approved", "rejected", "all"] as const).map((f) => (
          <button
            key={f}
            onClick={() => handleFilterChange(f)}
            style={{
              padding: "6px 14px",
              borderRadius: 8,
              border: `1px solid ${statusFilter === f ? "rgba(127,119,221,0.4)" : "rgba(255,255,255,0.1)"}`,
              background:
                statusFilter === f ? "rgba(127,119,221,0.12)" : "transparent",
              color: statusFilter === f ? "#7F77DD" : "rgba(255,255,255,0.4)",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              textTransform: "capitalize",
            }}
          >
            {f}
          </button>
        ))}
      </div>

      {actionError && (
        <div
          style={{
            fontSize: 12,
            color: "#EF4444",
            background: "rgba(239,68,68,0.08)",
            border: "1px solid rgba(239,68,68,0.25)",
            borderRadius: 8,
            padding: "8px 12px",
            marginBottom: 12,
          }}
        >
          {actionError}
        </div>
      )}

      {isPending && payments.length === 0 ? (
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.3)" }}>
          Loading...
        </p>
      ) : payments.length === 0 ? (
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>
          No {statusFilter === "all" ? "" : statusFilter} payments found.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {payments.map((p) => {
            const sc = STATUS_COLORS[p.status];
            return (
              <div
                key={p.id}
                style={{
                  padding: "16px",
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.015)",
                  border: "1px solid rgba(255,255,255,0.06)",
                }}
              >
                {/* Header row */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    marginBottom: 12,
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: "#fff",
                        marginBottom: 2,
                      }}
                    >
                      {p.first_name} {p.last_name}
                    </div>
                    <div
                      style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}
                    >
                      {p.email}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: sc.color,
                      background: sc.bg,
                      border: `1px solid ${sc.border}`,
                      borderRadius: 6,
                      padding: "3px 9px",
                      textTransform: "uppercase",
                      letterSpacing: 0.5,
                    }}
                  >
                    {p.status}
                  </span>
                </div>

                {/* Payment details grid */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fill, minmax(160px, 1fr))",
                    gap: 8,
                    marginBottom: 12,
                  }}
                >
                  {[
                    { label: "Total Paid", value: `৳${p.amount_bdt}` },
                    { label: "Premium", value: `৳${p.premium_amount_bdt}` },
                    {
                      label: "Coffee",
                      value:
                        p.coffee_amount_bdt > 0
                          ? `৳${p.coffee_amount_bdt} ☕`
                          : "—",
                    },
                    { label: "From bKash", value: p.bkash_number },
                    { label: "Transaction ID", value: p.transaction_id },
                    { label: "Submitted", value: formatDate(p.submitted_at) },
                  ].map((d) => (
                    <div key={d.label}>
                      <div
                        style={{
                          fontSize: 10,
                          color: "rgba(255,255,255,0.35)",
                          textTransform: "uppercase",
                          letterSpacing: 0.5,
                          marginBottom: 2,
                        }}
                      >
                        {d.label}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          color: "rgba(255,255,255,0.75)",
                          wordBreak: "break-all",
                        }}
                      >
                        {d.value}
                      </div>
                    </div>
                  ))}
                </div>

                {p.rejection_reason && (
                  <div
                    style={{
                      fontSize: 12,
                      color: "rgba(239,68,68,0.7)",
                      marginBottom: 10,
                    }}
                  >
                    Rejection reason: {p.rejection_reason}
                  </div>
                )}

                {/* Action buttons — pending only */}
                {p.status === "pending" && (
                  <div>
                    {rejectingId === p.id ? (
                      <div
                        style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
                      >
                        <input
                          value={rejectReason}
                          onChange={(e) =>
                            setRejectReason(e.target.value.slice(0, 500))
                          }
                          placeholder="Reason for rejection..."
                          style={{
                            flex: 1,
                            padding: "7px 10px",
                            borderRadius: 8,
                            border: "1px solid rgba(239,68,68,0.3)",
                            background: "rgba(239,68,68,0.05)",
                            color: "#fff",
                            fontSize: 12,
                            outline: "none",
                            minWidth: 180,
                          }}
                        />
                        <button
                          onClick={() => handleReject(p.id)}
                          disabled={processingId === p.id}
                          style={{
                            padding: "7px 14px",
                            borderRadius: 8,
                            border: "1px solid rgba(239,68,68,0.4)",
                            background: "rgba(239,68,68,0.12)",
                            color: "#EF4444",
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Confirm Reject
                        </button>
                        <button
                          onClick={() => {
                            setRejectingId(null);
                            setRejectReason("");
                          }}
                          style={{
                            padding: "7px 14px",
                            borderRadius: 8,
                            border: "1px solid rgba(255,255,255,0.1)",
                            background: "transparent",
                            color: "rgba(255,255,255,0.4)",
                            fontSize: 12,
                            cursor: "pointer",
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          onClick={() => handleApprove(p.id)}
                          disabled={processingId === p.id}
                          style={{
                            padding: "7px 16px",
                            borderRadius: 8,
                            border: "1px solid rgba(29,158,117,0.4)",
                            background: "rgba(29,158,117,0.1)",
                            color: "#1D9E75",
                            fontSize: 12,
                            fontWeight: 600,
                            cursor:
                              processingId === p.id ? "not-allowed" : "pointer",
                            opacity: processingId === p.id ? 0.5 : 1,
                          }}
                        >
                          ✓ Approve
                        </button>
                        <button
                          onClick={() => setRejectingId(p.id)}
                          disabled={processingId === p.id}
                          style={{
                            padding: "7px 16px",
                            borderRadius: 8,
                            border: "1px solid rgba(239,68,68,0.4)",
                            background: "rgba(239,68,68,0.08)",
                            color: "#EF4444",
                            fontSize: 12,
                            fontWeight: 600,
                            cursor:
                              processingId === p.id ? "not-allowed" : "pointer",
                            opacity: processingId === p.id ? 0.5 : 1,
                          }}
                        >
                          ✕ Reject
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalCount > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 16,
          }}
        >
          <span style={{ fontSize: 12, color: "rgba(255,255,255,0.35)" }}>
            {totalCount} total
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => handlePageChange(Math.max(1, page - 1))}
              disabled={page === 1}
              style={{
                padding: "6px 12px",
                borderRadius: 7,
                border: "1px solid rgba(255,255,255,0.1)",
                background: "transparent",
                color:
                  page === 1
                    ? "rgba(255,255,255,0.2)"
                    : "rgba(255,255,255,0.6)",
                fontSize: 12,
                cursor: page === 1 ? "not-allowed" : "pointer",
              }}
            >
              ← Prev
            </button>
            <span
              style={{
                fontSize: 12,
                color: "rgba(255,255,255,0.4)",
                padding: "6px 4px",
              }}
            >
              {page} / {totalPages}
            </span>
            <button
              onClick={() => handlePageChange(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages}
              style={{
                padding: "6px 12px",
                borderRadius: 7,
                border: "1px solid rgba(255,255,255,0.1)",
                background: "transparent",
                color:
                  page >= totalPages
                    ? "rgba(255,255,255,0.2)"
                    : "rgba(255,255,255,0.6)",
                fontSize: 12,
                cursor: page >= totalPages ? "not-allowed" : "pointer",
              }}
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
