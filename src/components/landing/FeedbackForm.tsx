"use client";

import { useState, useTransition } from "react";
import { submitFeedback } from "@/app/actions/feedback";

interface FeedbackFormProps {
  defaultName?: string;
  defaultEmail?: string;
}

const CATEGORIES = [
  { value: "bug", label: "🐛 Bug Report", color: "#EF4444" },
  { value: "feature", label: "💡 Feature Request", color: "#FBBF24" },
  { value: "general", label: "💬 General", color: "#7F77DD" },
];

export default function FeedbackForm({
  defaultName = "",
  defaultEmail = "",
}: FeedbackFormProps) {
  const isLoggedIn = !!defaultEmail;
  const [category, setCategory] = useState("general");
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{
    success: boolean;
    error?: string;
  } | null>(null);

  if (result?.success) {
    return (
      <div
        style={{
          maxWidth: 480,
          margin: "0 auto",
          textAlign: "center",
          padding: "32px 24px",
          borderRadius: 16,
          background: "rgba(29,158,117,0.06)",
          border: "1px solid rgba(29,158,117,0.25)",
        }}
      >
        <div style={{ fontSize: 28, marginBottom: 8 }}>✓</div>
        <p style={{ fontSize: 14, color: "#1D9E75", fontWeight: 600 }}>
          Thanks! Your feedback has been received.
        </p>
      </div>
    );
  }

  const handleSubmit = (formData: FormData) => {
    startTransition(async () => {
      const res = await submitFeedback(formData);
      setResult(res);
    });
  };

  return (
    <div
      style={{
        maxWidth: 480,
        margin: "0 auto",
        padding: "32px 28px",
        borderRadius: 16,
        background: "rgba(255,255,255,0.02)",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      <form action={handleSubmit}>
        {/* Category picker */}
        <div
          className="feedback-category-row"
          style={{
            display: "flex",
            gap: 8,
            marginBottom: 16,
            flexWrap: "wrap",
          }}
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setCategory(cat.value)}
              style={{
                flex: "1 1 auto",
                minWidth: 0,
                padding: "9px 8px",
                borderRadius: 9,
                border:
                  category === cat.value
                    ? `1px solid ${cat.color}66`
                    : "1px solid rgba(255,255,255,0.08)",
                background:
                  category === cat.value ? `${cat.color}15` : "transparent",
                color:
                  category === cat.value ? cat.color : "rgba(255,255,255,0.4)",
                fontSize: 11,
                fontWeight: 600,
                cursor: "pointer",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <input type="hidden" name="category" value={category} />

        <div
          className="feedback-name-email-row"
          style={{ display: "flex", gap: 10, marginBottom: 6 }}
        >
          <input
            name="name"
            defaultValue={defaultName}
            placeholder="Your name"
            required
            maxLength={100}
            readOnly={isLoggedIn}
            style={{
              flex: 1,
              padding: "10px 12px",
              borderRadius: 9,
              border: "1px solid rgba(127,119,221,0.25)",
              background: isLoggedIn
                ? "rgba(255,255,255,0.015)"
                : "rgba(255,255,255,0.03)",
              color: isLoggedIn ? "rgba(255,255,255,0.55)" : "#fff",
              fontSize: 13,
              outline: "none",
              boxSizing: "border-box",
              cursor: isLoggedIn ? "not-allowed" : "text",
            }}
          />
          <input
            name="email"
            type="email"
            defaultValue={defaultEmail}
            placeholder="Your email"
            required
            maxLength={254}
            readOnly={isLoggedIn}
            style={{
              flex: 1,
              padding: "10px 12px",
              borderRadius: 9,
              border: "1px solid rgba(127,119,221,0.25)",
              background: isLoggedIn
                ? "rgba(255,255,255,0.015)"
                : "rgba(255,255,255,0.03)",
              color: isLoggedIn ? "rgba(255,255,255,0.55)" : "#fff",
              fontSize: 13,
              outline: "none",
              boxSizing: "border-box",
              cursor: isLoggedIn ? "not-allowed" : "text",
            }}
          />
        </div>
        {isLoggedIn && (
          <div
            style={{
              fontSize: 11,
              color: "rgba(255,255,255,0.3)",
              marginBottom: 12,
            }}
          >
            🔒 Using your account details
          </div>
        )}

        <textarea
          name="message"
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
          placeholder="Tell us what's on your mind..."
          rows={5}
          required
          minLength={10}
          maxLength={2000}
          style={{
            width: "100%",
            padding: "12px 14px",
            borderRadius: 10,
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
            color: message.length > 1800 ? "#FBBF24" : "rgba(255,255,255,0.25)",
            marginBottom: 12,
          }}
        >
          {message.length} / 2000
        </div>

        {result?.error && (
          <div
            style={{
              fontSize: 12,
              color: "#EF4444",
              marginBottom: 12,
              textAlign: "center",
            }}
          >
            {result.error}
          </div>
        )}

        <button
          type="submit"
          disabled={isPending}
          style={{
            width: "100%",
            padding: "12px 0",
            borderRadius: 10,
            border: "none",
            background: "linear-gradient(135deg, #1D9E75, #378ADD)",
            color: "#fff",
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            opacity: isPending ? 0.6 : 1,
          }}
        >
          {isPending ? "Sending..." : "Send Feedback"}
        </button>
      </form>

      <style>{`
        @media (max-width: 480px) {
          .feedback-name-email-row {
            flex-direction: column !important;
          }
          .feedback-category-row {
            flex-wrap: wrap !important;
          }
          .feedback-category-row button {
            flex: 1 1 calc(50% - 4px) !important;
            font-size: 10px !important;
          }
        }
      `}</style>
    </div>
  );
}
