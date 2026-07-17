export default function AuthBackground() {
  return (
    <div
      aria-hidden
      style={{
        position: "fixed",
        inset: 0,
        zIndex: -1,
        overflow: "hidden",
        background: "#0a0a0a",
      }}
    >
      {/* Circuit-style grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(55,138,221,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(55,138,221,0.06) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />

      {/* Glow orbs */}
      <div
        style={{
          position: "absolute",
          top: "-10%",
          left: "-5%",
          width: 480,
          height: 480,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(127,119,221,0.16) 0%, transparent 70%)",
          filter: "blur(10px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: "-15%",
          right: "-5%",
          width: 520,
          height: 520,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(216,168,45,0.10) 0%, transparent 70%)",
          filter: "blur(10px)",
        }}
      />

      {/* Robot-arm joint mark, top-right, subtle */}
      <svg
        width="180"
        height="180"
        viewBox="0 0 140 140"
        style={{
          position: "absolute",
          top: "8%",
          right: "6%",
          opacity: 0.35,
        }}
      >
        <circle
          cx="30"
          cy="115"
          r="10"
          stroke="#D8A82D"
          strokeWidth="3"
          fill="none"
        />
        <line
          x1="30"
          y1="115"
          x2="68"
          y2="55"
          stroke="#D8A82D"
          strokeWidth="4"
        />
        <circle
          cx="68"
          cy="55"
          r="8"
          stroke="#378ADD"
          strokeWidth="3"
          fill="none"
        />
        <line
          x1="68"
          y1="55"
          x2="118"
          y2="28"
          stroke="#378ADD"
          strokeWidth="4"
        />
        <circle
          cx="118"
          cy="28"
          r="7"
          stroke="#D854A8"
          strokeWidth="3"
          fill="none"
        />
      </svg>

      {/* Scattered joint nodes, bottom-left */}
      <svg
        width="220"
        height="160"
        viewBox="0 0 220 160"
        style={{
          position: "absolute",
          bottom: "6%",
          left: "4%",
          opacity: 0.25,
        }}
      >
        <circle cx="20" cy="120" r="3" fill="#378ADD" />
        <circle cx="70" cy="90" r="3" fill="#D8A82D" />
        <circle cx="130" cy="110" r="3" fill="#378ADD" />
        <circle cx="180" cy="60" r="3" fill="#D854A8" />
        <line
          x1="20"
          y1="120"
          x2="70"
          y2="90"
          stroke="rgba(55,138,221,0.4)"
          strokeWidth="1"
        />
        <line
          x1="70"
          y1="90"
          x2="130"
          y2="110"
          stroke="rgba(216,168,45,0.4)"
          strokeWidth="1"
        />
        <line
          x1="130"
          y1="110"
          x2="180"
          y2="60"
          stroke="rgba(55,138,221,0.4)"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
