"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { submitReview } from "@/app/actions/reviews";

interface ReviewFormProps {
  isLoggedIn: boolean;
}

export default function ReviewForm({ isLoggedIn }: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [text, setText] = useState("");
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{
    success: boolean;
    error?: string;
  } | null>(null);

  if (!isLoggedIn) {
    return (
      <div
        style={{
          maxWidth: 480,
          margin: "0 auto",
          textAlign: "center",
          padding: "32px 24px",
          borderRadius: 16,
          background: "rgba(127,119,221,0.05)",
          border: "1px solid rgba(127,119,221,0.15)",
        }}
      >
        <p
          style={{
            fontSize: 14,
            color: "rgba(255,255,255,0.5)",
            marginBottom: 16,
          }}
        >
          Log in to share your experience with RoboSim.
        </p>
        <Link
          href="/auth/login?redirect=/landing"
          style={{
            display: "inline-block",
            padding: "10px 24px",
            borderRadius: 9,
            background: "linear-gradient(135deg, #7F77DD, #378ADD)",
            color: "#fff",
            fontSize: 13,
            fontWeight: 700,
            textDecoration: "none",
          }}
        >
          Log In to Review
        </Link>
      </div>
    );
  }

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
          Thank you! Your review has been submitted for approval.
        </p>
      </div>
    );
  }

  const handleSubmit = (formData: FormData) => {
    formData.set("rating", String(rating));
    startTransition(async () => {
      const res = await submitReview(formData);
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
      <h3
        style={{
          fontSize: 16,
          fontWeight: 700,
          color: "#fff",
          marginBottom: 20,
          textAlign: "center",
        }}
      >
        Leave a Review
      </h3>

      <form action={handleSubmit}>
        {/* Star picker */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 6,
            marginBottom: 20,
          }}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHoverRating(n)}
              onMouseLeave={() => setHoverRating(0)}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: 28,
                padding: 2,
                color:
                  n <= (hoverRating || rating)
                    ? "#FBBF24"
                    : "rgba(255,255,255,0.15)",
                transition: "color 0.15s ease, transform 0.1s ease",
                transform:
                  n <= (hoverRating || rating) ? "scale(1.1)" : "scale(1)",
              }}
            >
              ★
            </button>
          ))}
        </div>

        <textarea
          name="text"
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 1000))}
          placeholder="Share your experience with RoboSim..."
          rows={4}
          required
          minLength={10}
          maxLength={1000}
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
            color: text.length > 900 ? "#FBBF24" : "rgba(255,255,255,0.25)",
            marginBottom: 8,
          }}
        >
          {text.length} / 1000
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
          disabled={isPending || rating === 0}
          style={{
            width: "100%",
            padding: "12px 0",
            borderRadius: 10,
            border: "none",
            background:
              rating === 0
                ? "rgba(127,119,221,0.2)"
                : "linear-gradient(135deg, #7F77DD, #378ADD)",
            color: "#fff",
            fontSize: 13,
            fontWeight: 700,
            cursor: rating === 0 ? "not-allowed" : "pointer",
            opacity: isPending ? 0.6 : 1,
          }}
        >
          {isPending ? "Submitting..." : "Submit Review"}
        </button>
      </form>
    </div>
  );
}
