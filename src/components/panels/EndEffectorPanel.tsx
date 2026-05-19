"use client";

import { motion } from "framer-motion";
import { EndEffectorPose } from "@/types/robot";

interface EndEffectorPanelProps {
  pose: EndEffectorPose;
}

const POSITION_COLOR = "#1D9E75";
const ROTATION_COLOR = "#EF9F27";

function ValueRow({
  label,
  value,
  unit,
  color,
}: {
  label: string;
  value: number;
  unit: string;
  color: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "6px 0",
        borderBottom: "1px solid rgba(255,255,255,0.05)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <div
          style={{
            width: "20px",
            height: "20px",
            borderRadius: "4px",
            background: `${color}22`,
            border: `1px solid ${color}44`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "10px",
            fontWeight: 600,
            color: color,
          }}
        >
          {label}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: "3px" }}>
        <span
          style={{
            fontSize: "13px",
            fontWeight: 500,
            color: "#ffffff",
            fontFamily: "monospace",
            minWidth: "70px",
            textAlign: "right",
          }}
        >
          {value.toFixed(3)}
        </span>
        <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.3)" }}>
          {unit}
        </span>
      </div>
    </div>
  );
}

export default function EndEffectorPanel({ pose }: EndEffectorPanelProps) {
  return (
    <motion.div
      initial={{ x: 100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: "easeOut", delay: 0.1 }}
      style={{
        position: "absolute",
        top: "20px",
        right: "20px",
        width: "240px",
        background: "rgba(10, 10, 10, 0.85)",
        backdropFilter: "blur(16px)",
        border: "1px solid rgba(29, 158, 117, 0.3)",
        borderRadius: "16px",
        overflow: "hidden",
        zIndex: 10,
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "14px 16px",
          borderBottom: "1px solid rgba(29, 158, 117, 0.15)",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <div
          style={{
            width: "8px",
            height: "8px",
            borderRadius: "50%",
            background: POSITION_COLOR,
            boxShadow: `0 0 6px ${POSITION_COLOR}`,
          }}
        />
        <span
          style={{
            fontSize: "13px",
            fontWeight: 500,
            color: "#ffffff",
            letterSpacing: "0.04em",
          }}
        >
          End Effector
        </span>
        <span
          style={{
            fontSize: "10px",
            color: "rgba(29, 158, 117, 0.8)",
            background: "rgba(29, 158, 117, 0.15)",
            padding: "2px 6px",
            borderRadius: "4px",
            marginLeft: "auto",
          }}
        >
          Live FK
        </span>
      </div>

      {/* Position section */}
      <div style={{ padding: "12px 16px 8px" }}>
        <div
          style={{
            fontSize: "10px",
            fontWeight: 500,
            color: POSITION_COLOR,
            letterSpacing: "0.08em",
            marginBottom: "6px",
            textTransform: "uppercase",
          }}
        >
          Position (m)
        </div>
        <ValueRow label="X" value={pose.x} unit="m" color={POSITION_COLOR} />
        <ValueRow label="Y" value={pose.y} unit="m" color={POSITION_COLOR} />
        <ValueRow label="Z" value={pose.z} unit="m" color={POSITION_COLOR} />
      </div>

      {/* Divider */}
      <div
        style={{
          height: "1px",
          background: "rgba(255,255,255,0.05)",
          margin: "0 16px",
        }}
      />

      {/* Rotation section */}
      <div style={{ padding: "8px 16px 14px" }}>
        <div
          style={{
            fontSize: "10px",
            fontWeight: 500,
            color: ROTATION_COLOR,
            letterSpacing: "0.08em",
            marginBottom: "6px",
            textTransform: "uppercase",
          }}
        >
          Orientation (deg)
        </div>
        <ValueRow label="R" value={pose.roll} unit="°" color={ROTATION_COLOR} />
        <ValueRow
          label="P"
          value={pose.pitch}
          unit="°"
          color={ROTATION_COLOR}
        />
        <ValueRow label="Y" value={pose.yaw} unit="°" color={ROTATION_COLOR} />
      </div>
    </motion.div>
  );
}
