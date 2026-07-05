"use client";

import { useState, useEffect, useTransition } from "react";
import { getFeedbackInbox, type FeedbackRow } from "@/app/actions/admin";

const CATEGORY_META: Record<
  string,
  { label: string; color: string; icon: string }
> = {
  bug: { label: "Bug", color: "#EF4444", icon: "🐛" },
  feature: { label: "Feature", color: "#FBBF24", icon: "💡" },
  general: { label: "General", color: "#7F77DD", icon: "💬" },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const PER_PAGE = 15;

export default function FeedbackInboxPanel() {
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<"all" | "bug" | "feature" | "general">(
    "all",
  );
  const [isPending, startTransition] = useTransition();

  const totalPages = Math.max(1, Math.ceil(totalCount / PER_PAGE));

  const load = (targetPage: number, targetFilter: typeof filter) => {
    startTransition(async () => {
      const res = await getFeedbackInbox(targetPage, targetFilter);
      if (res.authorized) {
        setFeedback(res.feedback ?? []);
        setTotalCount(res.totalCount ?? 0);
      }
    });
  };

  useEffect(() => {
    load(1, "all");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterChange = (newFilter: typeof filter) => {
    setFilter(newFilter);
    setPage(1);
    load(1, newFilter);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    load(newPage, filter);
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
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <h3 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}>
          📬 Feedback Inbox
        </h3>
        <div style={{ display: "flex", gap: 6 }}>
          {(["all", "bug", "feature", "general"] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => handleFilterChange(cat)}
              style={{
                padding: "5px 12px",
                borderRadius: 7,
                border: `1px solid ${filter === cat ? "rgba(127,119,221,0.4)" : "rgba(255,255,255,0.1)"}`,
                background:
                  filter === cat ? "rgba(127,119,221,0.12)" : "transparent",
                color: filter === cat ? "#7F77DD" : "rgba(255,255,255,0.4)",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
                textTransform: "capitalize",
              }}
            >
              {cat === "all"
                ? "All"
                : `${CATEGORY_META[cat].icon} ${CATEGORY_META[cat].label}`}
            </button>
          ))}
        </div>
      </div>

      {isPending && feedback.length === 0 ? (
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.3)" }}>
          Loading...
        </p>
      ) : feedback.length === 0 ? (
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>
          No feedback in this category yet.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {feedback.map((f) => {
            const meta = CATEGORY_META[f.category];
            return (
              <div
                key={f.id}
                style={{
                  padding: "14px 16px",
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.02)",
                  border: `1px solid ${meta.color}22`,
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
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        color: meta.color,
                        background: `${meta.color}15`,
                        borderRadius: 5,
                        padding: "2px 8px",
                      }}
                    >
                      {meta.icon} {meta.label}
                    </span>
                    <span
                      style={{ fontSize: 12, fontWeight: 600, color: "#fff" }}
                    >
                      {f.name}
                    </span>
                    {f.user_id && (
                      <span
                        title="Verified RoboSim user"
                        style={{ fontSize: 10, color: "#1D9E75" }}
                      >
                        ✓
                      </span>
                    )}
                  </div>
                  <span
                    style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}
                  >
                    {formatDate(f.created_at)}
                  </span>
                </div>
                <p
                  style={{
                    fontSize: 11,
                    color: "rgba(255,255,255,0.35)",
                    marginBottom: 6,
                  }}
                >
                  {f.email}
                </p>
                <p
                  style={{
                    fontSize: 13,
                    color: "rgba(255,255,255,0.65)",
                    lineHeight: 1.6,
                    margin: 0,
                  }}
                >
                  {f.message}
                </p>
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
