export default function StarRating({
  rating,
  size = 14,
}: {
  rating: number;
  size?: number;
}) {
  return (
    <div style={{ display: "flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          style={{
            fontSize: size,
            color: n <= rating ? "#FBBF24" : "rgba(255,255,255,0.15)",
            lineHeight: 1,
          }}
        >
          ★
        </span>
      ))}
    </div>
  );
}
