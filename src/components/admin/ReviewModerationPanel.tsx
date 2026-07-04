"use client";

import { useState, useEffect, useTransition } from "react";
import {
  getPendingReviews,
  moderateReview,
  type PendingReviewRow,
} from "@/app/actions/admin";

export default function ReviewModerationPanel() {
  const [reviews, setReviews] = useState<PendingReviewRow[]>([]);
  const [isPending, startTransition] = useTransition();
  const [processingId, setProcessingId] = useState<string | null>(null);

  const load = () => {
    startTransition(async () => {
      const res = await getPendingReviews();
      if (res.authorized) setReviews(res.reviews ?? []);
    });
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAction = (id: string, action: "approve" | "reject") => {
    setProcessingId(id);
    startTransition(async () => {
      const res = await moderateReview(id, action);
      if (res.success) {
        setReviews((prev) => prev.filter((r) => r.id !== id));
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
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 16,
        }}
      >
        <h3 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}>
          ⭐ Pending Reviews
        </h3>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: reviews.length > 0 ? "#FBBF24" : "rgba(255,255,255,0.3)",
            background:
              reviews.length > 0 ? "rgba(251,191,36,0.12)" : "transparent",
            borderRadius: 6,
            padding: reviews.length > 0 ? "3px 9px" : 0,
          }}
        >
          {reviews.length} pending
        </span>
      </div>

      {isPending && reviews.length === 0 ? (
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.3)" }}>
          Loading...
        </p>
      ) : reviews.length === 0 ? (
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>
          No reviews awaiting moderation.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {reviews.map((r) => (
            <div
              key={r.id}
              style={{
                padding: "16px",
                borderRadius: 12,
                background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 8,
                }}
              >
                <div>
                  <span
                    style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}
                  >
                    {r.first_name} {r.last_name}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      color: "rgba(255,255,255,0.35)",
                      marginLeft: 8,
                    }}
                  >
                    {r.email}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 1 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span
                      key={n}
                      style={{
                        fontSize: 13,
                        color:
                          n <= r.rating ? "#FBBF24" : "rgba(255,255,255,0.15)",
                      }}
                    >
                      ★
                    </span>
                  ))}
                </div>
              </div>

              {r.text && (
                <p
                  style={{
                    fontSize: 13,
                    color: "rgba(255,255,255,0.6)",
                    lineHeight: 1.6,
                    marginBottom: 12,
                  }}
                >
                  `&quot;`{r.text}`&quot;`
                </p>
              )}

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => handleAction(r.id, "approve")}
                  disabled={processingId === r.id}
                  style={{
                    padding: "6px 14px",
                    borderRadius: 8,
                    border: "1px solid rgba(29,158,117,0.4)",
                    background: "rgba(29,158,117,0.1)",
                    color: "#1D9E75",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: processingId === r.id ? "not-allowed" : "pointer",
                    opacity: processingId === r.id ? 0.5 : 1,
                  }}
                >
                  ✓ Approve
                </button>
                <button
                  onClick={() => handleAction(r.id, "reject")}
                  disabled={processingId === r.id}
                  style={{
                    padding: "6px 14px",
                    borderRadius: 8,
                    border: "1px solid rgba(239,68,68,0.4)",
                    background: "rgba(239,68,68,0.08)",
                    color: "#EF4444",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: processingId === r.id ? "not-allowed" : "pointer",
                    opacity: processingId === r.id ? 0.5 : 1,
                  }}
                >
                  ✕ Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
