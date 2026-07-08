"use client";

import { useState, useTransition, useEffect } from "react";
import { getRecipientCount, sendAnnouncement } from "@/app/actions/admin";

export default function AnnouncementComposer() {
  const [audience, setAudience] = useState<"all" | "normal" | "premium">("all");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [recipientCount, setRecipientCount] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{
    success: boolean;
    error?: string;
    sentCount?: number;
    failedCount?: number;
  } | null>(null);

  useEffect(() => {
    getRecipientCount(audience).then((res) => {
      if (res.authorized) setRecipientCount(res.count ?? 0);
    });
  }, [audience]);

  const handleSend = () => {
    setResult(null);
    startTransition(async () => {
      const res = await sendAnnouncement(subject, body, audience);
      setResult(res);
      // Clear the form on a full success (no failures) so the admin can't
      // accidentally double-submit the same announcement.
      if (res.success && !res.failedCount) {
        setSubject("");
        setBody("");
      }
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
          gap: 10,
          marginBottom: 16,
        }}
      >
        <h3 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}>
          📢 Email Announcement
        </h3>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {(["all", "normal", "premium"] as const).map((a) => (
          <button
            key={a}
            onClick={() => setAudience(a)}
            style={{
              padding: "6px 14px",
              borderRadius: 8,
              border: `1px solid ${audience === a ? "rgba(127,119,221,0.4)" : "rgba(255,255,255,0.1)"}`,
              background:
                audience === a ? "rgba(127,119,221,0.12)" : "transparent",
              color: audience === a ? "#7F77DD" : "rgba(255,255,255,0.4)",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              textTransform: "capitalize",
            }}
          >
            {a === "all" ? "All Users" : `${a} Only`}
          </button>
        ))}
        {recipientCount !== null && (
          <span
            style={{
              fontSize: 12,
              color: "rgba(255,255,255,0.35)",
              alignSelf: "center",
              marginLeft: 4,
            }}
          >
            → {recipientCount} recipient{recipientCount !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      <input
        value={subject}
        onChange={(e) => setSubject(e.target.value.slice(0, 200))}
        placeholder="Subject line..."
        maxLength={200}
        style={{
          width: "100%",
          padding: "10px 12px",
          borderRadius: 9,
          border: "1px solid rgba(127,119,221,0.25)",
          background: "rgba(255,255,255,0.03)",
          color: "#fff",
          fontSize: 13,
          outline: "none",
          marginBottom: 10,
          boxSizing: "border-box",
        }}
      />

      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value.slice(0, 5000))}
        placeholder="Write your announcement..."
        rows={6}
        maxLength={5000}
        style={{
          width: "100%",
          padding: "12px",
          borderRadius: 9,
          border: "1px solid rgba(127,119,221,0.25)",
          background: "rgba(255,255,255,0.03)",
          color: "#fff",
          fontSize: 13,
          resize: "vertical",
          outline: "none",
          fontFamily: "inherit",
          marginBottom: 4,
          boxSizing: "border-box",
        }}
      />
      <div
        style={{
          textAlign: "right",
          fontSize: 11,
          color: "rgba(255,255,255,0.25)",
          marginBottom: 12,
        }}
      >
        {body.length} / 5000
      </div>

      {result && (
        <div
          style={{
            fontSize: 12,
            color: result.success
              ? result.failedCount
                ? "#FBBF24"
                : "#1D9E75"
              : "#EF4444",
            background: result.success
              ? result.failedCount
                ? "rgba(251,191,36,0.08)"
                : "rgba(29,158,117,0.08)"
              : "rgba(239,68,68,0.08)",
            border: `1px solid ${
              result.success
                ? result.failedCount
                  ? "rgba(251,191,36,0.25)"
                  : "rgba(29,158,117,0.25)"
                : "rgba(239,68,68,0.25)"
            }`,
            borderRadius: 8,
            padding: "10px 12px",
            marginBottom: 12,
          }}
        >
          {result.success
            ? result.failedCount
              ? `Sent to ${result.sentCount} recipient(s) — ${result.failedCount} failed`
              : `Sent to ${result.sentCount} recipient(s) successfully`
            : result.error}
        </div>
      )}

      <button
        onClick={handleSend}
        disabled={isPending || !subject.trim() || !body.trim()}
        style={{
          padding: "10px 22px",
          borderRadius: 9,
          border: "none",
          background:
            !subject.trim() || !body.trim()
              ? "rgba(127,119,221,0.2)"
              : "linear-gradient(135deg, #7F77DD, #378ADD)",
          color: "#fff",
          fontSize: 13,
          fontWeight: 700,
          cursor:
            isPending || !subject.trim() || !body.trim()
              ? "not-allowed"
              : "pointer",
          opacity: isPending ? 0.6 : 1,
        }}
      >
        {isPending ? "Validating..." : "Send Announcement"}
      </button>
    </div>
  );
}
