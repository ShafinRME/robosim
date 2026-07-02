import { getApprovedReviews } from "@/app/actions/reviews";
import { createClient } from "@/lib/supabase/server";
import StarRating from "./StarRating";
import ReviewForm from "./ReviewForm";

const AVATAR_COLORS = ["#7F77DD", "#1D9E75", "#378ADD", "#D85A30", "#D4537E"];

function getAvatarColor(name: string): string {
  const idx = name.charCodeAt(0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[idx];
}

export default async function Reviews() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const reviews = await getApprovedReviews();
  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        ).toFixed(1)
      : null;

  return (
    <section
      id="reviews"
      style={{
        padding: "120px 6vw",
        background: "#0a0a0a",
        borderTop: "1px solid rgba(255,255,255,0.05)",
      }}
    >
      <div style={{ textAlign: "center", marginBottom: 60 }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "5px 14px",
            borderRadius: 999,
            background: "rgba(127,119,221,0.1)",
            border: "1px solid rgba(127,119,221,0.25)",
            marginBottom: 20,
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "#7F77DD",
              letterSpacing: 1.5,
              textTransform: "uppercase",
            }}
          >
            {reviews.length > 0 ? `${reviews.length} Reviews` : "Reviews"}
          </span>
        </div>

        <h2
          style={{
            fontSize: "clamp(28px, 4vw, 48px)",
            fontWeight: 800,
            color: "#fff",
            letterSpacing: -1.5,
            marginBottom: 16,
          }}
        >
          What Researchers &amp; Students Say
        </h2>

        {avgRating && (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              marginTop: 8,
            }}
          >
            <StarRating rating={Math.round(parseFloat(avgRating))} size={18} />
            <span
              style={{
                fontSize: 15,
                fontWeight: 700,
                color: "#fff",
              }}
            >
              {avgRating}
            </span>
            <span
              style={{
                fontSize: 13,
                color: "rgba(255,255,255,0.4)",
              }}
            >
              average rating
            </span>
          </div>
        )}
      </div>

      {/* Review cards */}
      {reviews.length > 0 ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
            gap: 20,
            maxWidth: 1100,
            margin: "0 auto 56px",
          }}
        >
          {reviews.map((review) => {
            const color = getAvatarColor(review.first_name);
            return (
              <div
                key={review.id}
                style={{
                  background: "rgba(255,255,255,0.02)",
                  border: "1px solid rgba(255,255,255,0.06)",
                  borderRadius: 16,
                  padding: "24px",
                }}
              >
                <StarRating rating={review.rating} />

                {review.text && (
                  <p
                    style={{
                      fontSize: 14,
                      color: "rgba(255,255,255,0.7)",
                      lineHeight: 1.7,
                      margin: "14px 0 20px",
                    }}
                  >
                    `&quot;`{review.text}`&quot;`
                  </p>
                )}

                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      background: `${color}20`,
                      border: `1px solid ${color}40`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 14,
                      fontWeight: 700,
                      color,
                      flexShrink: 0,
                    }}
                  >
                    {review.first_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#fff",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      {review.first_name}
                      {review.is_verified && (
                        <span
                          title="Verified RoboSim user"
                          style={{ fontSize: 11, color: "#1D9E75" }}
                        >
                          ✓
                        </span>
                      )}
                    </div>
                    {review.university && (
                      <div
                        style={{
                          fontSize: 11,
                          color: "rgba(255,255,255,0.35)",
                        }}
                      >
                        {review.university}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          style={{
            textAlign: "center",
            padding: "40px 20px",
            marginBottom: 56,
          }}
        >
          <p style={{ fontSize: 14, color: "rgba(255,255,255,0.3)" }}>
            Be the first to share your experience with RoboSim.
          </p>
        </div>
      )}

      {/* Review submission form */}
      <ReviewForm isLoggedIn={!!user} />
    </section>
  );
}
