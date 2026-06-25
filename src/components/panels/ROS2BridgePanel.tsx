/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useState, useEffect, useRef } from "react";
import { RobotConfig } from "@/types/robot";
import {
  buildROS2Config,
  buildJointStateMessage,
  generateROS2Node,
  generateLaunchFile,
  generateMinimalURDF,
  generateROS2Readme,
  downloadTextFile,
  downloadJointStateJSON,
  JointStateMessage,
} from "@/lib/ros2BridgeGenerator";

// ─── Props ────────────────────────────────────────────────────────────────────

interface ROS2BridgePanelProps {
  config: RobotConfig;
  anglesDeg: number[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

// ─── Code Block ───────────────────────────────────────────────────────────────

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div
      style={{
        position: "relative",
        background: "rgba(0,0,0,0.4)",
        border: "1px solid rgba(255,255,255,0.06)",
        borderRadius: 8,
        padding: "8px 10px",
        marginBottom: 8,
        fontFamily: "monospace",
        fontSize: 10,
        color: "#1D9E75",
        lineHeight: 1.6,
        overflowX: "auto",
        whiteSpace: "pre",
      }}
    >
      {code}
      <button
        onClick={handleCopy}
        style={{
          position: "absolute",
          top: 4,
          right: 4,
          fontSize: 9,
          padding: "2px 6px",
          borderRadius: 4,
          border: "1px solid rgba(255,255,255,0.1)",
          background: "rgba(255,255,255,0.05)",
          color: copied ? "#1D9E75" : "#666",
          cursor: "pointer",
        }}
      >
        {copied ? "✓" : "copy"}
      </button>
    </div>
  );
}

// ─── Download Row ─────────────────────────────────────────────────────────────

function DownloadRow({
  icon,
  label,
  sublabel,
  color,
  onClick,
}: {
  icon: string;
  label: string;
  sublabel: string;
  color: string;
  onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "9px 12px",
        borderRadius: 8,
        border: `1px solid ${hovered ? `${color}55` : "rgba(255,255,255,0.07)"}`,
        background: hovered ? `${color}12` : "rgba(255,255,255,0.03)",
        cursor: "pointer",
        transition: "all 0.15s ease",
        marginBottom: 6,
        textAlign: "left",
      }}
    >
      <span style={{ fontSize: 18, flexShrink: 0 }}>{icon}</span>
      <div style={{ flex: 1 }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: hovered ? color : "#ccc",
            transition: "color 0.15s",
          }}
        >
          {label}
        </div>
        <div style={{ fontSize: 9, color: "#555", marginTop: 1 }}>
          {sublabel}
        </div>
      </div>
      <span style={{ fontSize: 12, color: "#444" }}>⬇</span>
    </button>
  );
}

// ─── Live Message Preview ─────────────────────────────────────────────────────

function LiveMessagePreview({ msg }: { msg: JointStateMessage }) {
  const posStr = msg.position
    .map((p, i) => `  ${msg.name[i]}: ${p.toFixed(4)} rad`)
    .join("\n");

  return (
    <div
      style={{
        background: "rgba(0,0,0,0.4)",
        border: "1px solid rgba(29,158,117,0.2)",
        borderRadius: 8,
        padding: "8px 10px",
        fontFamily: "monospace",
        fontSize: 9,
        color: "#1D9E75",
        lineHeight: 1.7,
        whiteSpace: "pre",
        overflowX: "auto",
      }}
    >
      {`header:\n  frame_id: "${msg.header.frame_id}"\n  stamp:\n    sec: ${msg.header.stamp.sec}\nname: [${msg.name.join(", ")}]\nposition:\n${posStr}`}
    </div>
  );
}

// ─── Section Header ───────────────────────────────────────────────────────────

function SectionHeader({ label }: { label: string }) {
  return (
    <div
      style={{
        fontSize: 10,
        color: "#555",
        letterSpacing: 0.8,
        textTransform: "uppercase",
        marginBottom: 8,
        marginTop: 14,
      }}
    >
      {label}
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────

export default function ROS2BridgePanel({
  config,
  anglesDeg,
}: ROS2BridgePanelProps) {
  const [publishHz, setPublishHz] = useState(50);
  const [livePreview, setLivePreview] = useState(false);
  const [currentMsg, setCurrentMsg] = useState<JointStateMessage | null>(null);
  const [downloaded, setDownloaded] = useState<Set<string>>(new Set());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const exportDate = today();
  const ros2Config = buildROS2Config(config, publishHz);

  // ── Live preview update ───────────────────────────────────────
  useEffect(() => {
    if (livePreview) {
      intervalRef.current = setInterval(() => {
        setCurrentMsg(buildJointStateMessage(ros2Config, anglesDeg));
      }, 100);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setCurrentMsg(null);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [livePreview, anglesDeg, ros2Config]);

  const markDownloaded = (key: string) =>
    setDownloaded((prev) => new Set(prev).add(key));

  // ── Download handlers ─────────────────────────────────────────

  const handleDownloadNode = () => {
    const script = generateROS2Node(ros2Config, exportDate);
    downloadTextFile(script, `robosim_ros2_node_${exportDate}.py`);
    markDownloaded("node");
  };

  const handleDownloadLaunch = () => {
    const launch = generateLaunchFile(ros2Config, exportDate);
    downloadTextFile(launch, `robosim_launch_${exportDate}.py`);
    markDownloaded("launch");
  };

  const handleDownloadURDF = () => {
    const urdf = generateMinimalURDF(config);
    downloadTextFile(urdf, `robosim_${ros2Config.robotName}.urdf`);
    markDownloaded("urdf");
  };

  const handleDownloadSnapshot = () => {
    const msg = buildJointStateMessage(ros2Config, anglesDeg);
    downloadJointStateJSON(msg, `robosim_joint_state_${exportDate}.json`);
    markDownloaded("snapshot");
  };

  const handleDownloadReadme = () => {
    const readme = generateROS2Readme(ros2Config, exportDate);
    downloadTextFile(readme, "ROS2_README.txt");
    markDownloaded("readme");
  };

  const handleDownloadAll = () => {
    handleDownloadNode();
    setTimeout(handleDownloadLaunch, 200);
    setTimeout(handleDownloadURDF, 400);
    setTimeout(handleDownloadSnapshot, 600);
    setTimeout(handleDownloadReadme, 800);
  };

  // ── Render ────────────────────────────────────────────────────

  return (
    <div style={{ width: "100%", userSelect: "none" }}>
      {/* Description */}
      <div
        style={{
          fontSize: 11,
          color: "rgba(255,255,255,0.35)",
          lineHeight: 1.6,
          marginBottom: 14,
        }}
      >
        Generate ROS2-compatible files from your RoboSim session. Publish joint
        states to RViz2, MoveIt2, or any ROS2 node.
      </div>

      {/* Robot info */}
      <div
        style={{
          padding: "8px 12px",
          borderRadius: 8,
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.07)",
          marginBottom: 12,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#fff" }}>
            {config.name}
          </div>
          <div style={{ fontSize: 9, color: config.color }}>
            {config.dof}-DOF · {config.joints.map((j) => j.name).join(", ")}
          </div>
        </div>
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: config.color,
            boxShadow: `0 0 6px ${config.color}`,
          }}
        />
      </div>

      {/* Topic info */}
      <div
        style={{
          padding: "8px 12px",
          borderRadius: 8,
          background: "rgba(29,158,117,0.06)",
          border: "1px solid rgba(29,158,117,0.2)",
          marginBottom: 12,
        }}
      >
        <div style={{ fontSize: 9, color: "#555", marginBottom: 4 }}>
          ROS2 Topic
        </div>
        <div
          style={{
            fontFamily: "monospace",
            fontSize: 11,
            color: "#1D9E75",
            fontWeight: 700,
          }}
        >
          {ros2Config.topicName}
        </div>
        <div style={{ fontSize: 9, color: "#555", marginTop: 2 }}>
          sensor_msgs/JointState · {ros2Config.frameid}
        </div>
      </div>

      {/* Publish Hz control */}
      <SectionHeader label="Publish Rate" />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 14,
        }}
      >
        <input
          type="range"
          min={1}
          max={100}
          value={publishHz}
          onChange={(e) => setPublishHz(parseInt(e.target.value))}
          style={{ flex: 1, accentColor: "#1D9E75" }}
        />
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: "#1D9E75",
            minWidth: 50,
            textAlign: "right",
            fontFamily: "monospace",
          }}
        >
          {publishHz} Hz
        </div>
      </div>

      {/* Live preview toggle */}
      <SectionHeader label="Live Message Preview" />
      <button
        onClick={() => setLivePreview((v) => !v)}
        style={{
          width: "100%",
          padding: "8px 0",
          borderRadius: 8,
          border: `1px solid ${livePreview ? "rgba(29,158,117,0.5)" : "rgba(255,255,255,0.1)"}`,
          background: livePreview
            ? "rgba(29,158,117,0.12)"
            : "rgba(255,255,255,0.04)",
          color: livePreview ? "#1D9E75" : "#666",
          fontSize: 11,
          fontWeight: 700,
          cursor: "pointer",
          marginBottom: 8,
          transition: "all 0.2s ease",
        }}
      >
        {livePreview
          ? "● LIVE — sensor_msgs/JointState"
          : "▶ Start Live Preview"}
      </button>

      {currentMsg && <LiveMessagePreview msg={currentMsg} />}

      {/* Downloads */}
      <SectionHeader label="Download Files" />

      <DownloadRow
        icon="🐍"
        label="ROS2 Publisher Node (.py)"
        sublabel="python3 robosim_ros2_node.py"
        color="#3B82F6"
        onClick={handleDownloadNode}
      />

      <DownloadRow
        icon="🚀"
        label="Launch File (.py)"
        sublabel="ros2 launch robosim_launch.py"
        color="#7F77DD"
        onClick={handleDownloadLaunch}
      />

      <DownloadRow
        icon="🤖"
        label="Minimal URDF"
        sublabel="Load robot model in RViz2"
        color="#D85A30"
        onClick={handleDownloadURDF}
      />

      <DownloadRow
        icon="📸"
        label="JointState Snapshot (.json)"
        sublabel="Current pose as ROS2 message JSON"
        color="#FBBF24"
        onClick={handleDownloadSnapshot}
      />

      <DownloadRow
        icon="📄"
        label="README.txt"
        sublabel="Setup + rosbridge instructions"
        color="#1D9E75"
        onClick={handleDownloadReadme}
      />

      {/* Divider */}
      <div
        style={{
          height: 1,
          background: "rgba(255,255,255,0.05)",
          margin: "10px 0",
        }}
      />

      {/* Download all */}
      <button
        onClick={handleDownloadAll}
        style={{
          width: "100%",
          padding: "10px 0",
          borderRadius: 10,
          border: "1px solid rgba(29,158,117,0.4)",
          background: "rgba(29,158,117,0.12)",
          color: "#1D9E75",
          fontSize: 12,
          fontWeight: 700,
          cursor: "pointer",
          letterSpacing: 0.5,
          marginBottom: 10,
          transition: "all 0.2s ease",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = "rgba(29,158,117,0.22)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = "rgba(29,158,117,0.12)";
        }}
      >
        ⬇ Download All ROS2 Files
      </button>

      {/* Downloaded confirmation */}
      {downloaded.size > 0 && (
        <div
          style={{
            padding: "6px 12px",
            borderRadius: 8,
            background: "rgba(29,158,117,0.08)",
            border: "1px solid rgba(29,158,117,0.2)",
            fontSize: 10,
            color: "#1D9E75",
            textAlign: "center",
            marginBottom: 10,
          }}
        >
          ✓ {downloaded.size} file{downloaded.size > 1 ? "s" : ""} downloaded
        </div>
      )}

      {/* Quick start */}
      <SectionHeader label="Quick Start" />

      <div
        style={{
          fontSize: 10,
          color: "#666",
          marginBottom: 4,
        }}
      >
        1. Source ROS2
      </div>
      <CodeBlock code="source /opt/ros/humble/setup.bash" />

      <div style={{ fontSize: 10, color: "#666", marginBottom: 4 }}>
        2. Run publisher
      </div>
      <CodeBlock code={`python3 robosim_ros2_node_${exportDate}.py`} />

      <div style={{ fontSize: 10, color: "#666", marginBottom: 4 }}>
        3. Verify topic
      </div>
      <CodeBlock code={`ros2 topic echo ${ros2Config.topicName}`} />

      {/* Footer */}
      <div
        style={{
          marginTop: 12,
          paddingTop: 10,
          borderTop: "1px solid rgba(255,255,255,0.04)",
          fontSize: 9,
          color: "#444",
          lineHeight: 1.7,
          textAlign: "center",
        }}
      >
        Compatible with ROS2 Humble and later
        <br />
        sensor_msgs/JointState · radians
        <br />
        rosbridge_suite for live WebSocket streaming
      </div>
    </div>
  );
}
