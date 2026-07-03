interface BenchmarkHistoryCardProps {
  benchmarkCount: number;
}

export default function BenchmarkHistoryCard({
  benchmarkCount,
}: BenchmarkHistoryCardProps) {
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
          marginBottom: 12,
        }}
      >
        <span style={{ fontSize: 20 }}>🏁</span>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}>
          Benchmark Reports
        </h3>
      </div>

      {benchmarkCount === 0 ? (
        <p
          style={{
            fontSize: 12,
            color: "rgba(255,255,255,0.4)",
            marginBottom: 14,
          }}
        >
          No custom robot designs saved yet. Use the DH Editor in the simulator
          to create and benchmark your own configuration.
        </p>
      ) : (
        <>
          <div
            style={{
              fontSize: 26,
              fontWeight: 800,
              color: "#7F77DD",
              fontVariantNumeric: "tabular-nums",
              marginBottom: 4,
            }}
          >
            {benchmarkCount}
          </div>
          <p
            style={{
              fontSize: 12,
              color: "rgba(255,255,255,0.4)",
              marginBottom: 14,
            }}
          >
            Custom robot design{benchmarkCount !== 1 ? "s" : ""} saved with
            benchmark results.
          </p>
        </>
      )}

      <div
        style={{
          fontSize: 11,
          color: "rgba(255,255,255,0.3)",
          padding: "10px 12px",
          borderRadius: 8,
          background: "rgba(255,255,255,0.015)",
          border: "1px solid rgba(255,255,255,0.04)",
        }}
      >
        💡 Design custom robots in Tutorial 10 (Capstone) to build your
        benchmark history.
      </div>
    </div>
  );
}
