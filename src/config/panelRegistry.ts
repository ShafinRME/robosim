// ─── Types ────────────────────────────────────────────────────────────────────

export type PanelWidth = "narrow" | "normal" | "wide" | "extra";

export type GroupId = "control" | "analysis" | "research" | "info";

export interface PanelDefinition {
  id: string;
  icon: string;
  label: string;
  shortcut: string; // single key, e.g. "J"
  group: GroupId;
  width: PanelWidth;
  defaultOpen: boolean; // open on first load
}

export interface GroupDefinition {
  id: GroupId;
  label: string;
  color: string;
}

// ─── Panel Width Map ──────────────────────────────────────────────────────────

export const PANEL_WIDTHS: Record<PanelWidth, number> = {
  narrow: 280,
  normal: 320,
  wide: 440,
  extra: 480,
};

// ─── Group Definitions ────────────────────────────────────────────────────────

export const GROUPS: GroupDefinition[] = [
  { id: "control", label: "Control", color: "#378ADD" },
  { id: "analysis", label: "Analysis", color: "#7F77DD" },
  { id: "research", label: "Research", color: "#1D9E75" },
  { id: "info", label: "Info", color: "#D85A30" },
];

// ─── Panel Registry ───────────────────────────────────────────────────────────

export const PANEL_REGISTRY: PanelDefinition[] = [
  {
    id: "ik",
    icon: "🎯",
    label: "Inverse Kinematics",
    shortcut: "I",
    group: "control",
    width: "wide",
    defaultOpen: false,
  },
  {
    id: "waypoints",
    icon: "🛤",
    label: "Waypoints",
    shortcut: "W",
    group: "control",
    width: "wide",
    defaultOpen: false,
  },
  {
    id: "gripper",
    icon: "✋",
    label: "Gripper",
    shortcut: "G",
    group: "control",
    width: "narrow",
    defaultOpen: false,
  },
  {
    id: "singularity",
    icon: "⚠️",
    label: "Singularity",
    shortcut: "S",
    group: "analysis",
    width: "narrow",
    defaultOpen: false,
  },
  {
    id: "dynamics",
    icon: "⚡",
    label: "Dynamics",
    shortcut: "D",
    group: "analysis",
    width: "normal",
    defaultOpen: false,
  },
  {
    id: "graph",
    icon: "📈",
    label: "Dynamics Graph",
    shortcut: "Q",
    group: "analysis",
    width: "extra",
    defaultOpen: false,
  },
  {
    id: "dheditor",
    icon: "🔧",
    label: "DH Editor",
    shortcut: "H",
    group: "research",
    width: "wide",
    defaultOpen: false,
  },
  {
    id: "performance",
    icon: "📊",
    label: "Performance",
    shortcut: "P",
    group: "research",
    width: "normal",
    defaultOpen: false,
  },
  {
    id: "export",
    icon: "💾",
    label: "Data Export",
    shortcut: "E",
    group: "research",
    width: "normal",
    defaultOpen: false,
  },
  {
    id: "endeffector",
    icon: "📍",
    label: "End Effector",
    shortcut: "F",
    group: "info",
    width: "narrow",
    defaultOpen: false,
  },
  {
    id: "jacobian",
    icon: "🔢",
    label: "Jacobian Matrix",
    shortcut: "J",
    group: "info",
    width: "normal",
    defaultOpen: false,
  },
  {
    id: "orientation",
    icon: "🧭",
    label: "Euler / Quaternion",
    shortcut: "O",
    group: "info",
    width: "normal",
    defaultOpen: false,
  },
  {
    id: "workspace",
    icon: "🗺",
    label: "Workspace Compare",
    shortcut: "K",
    group: "research",
    width: "normal",
    defaultOpen: false,
  },
  {
    id: "theory",
    icon: "📐",
    label: "Theory Reference",
    shortcut: "T",
    group: "info",
    width: "wide",
    defaultOpen: false,
  },
  {
    id: "challenge",
    icon: "🏆",
    label: "Challenges",
    shortcut: "C",
    group: "info",
    width: "normal",
    defaultOpen: false,
  },
  {
    id: "urdf",
    icon: "🤖",
    label: "URDF Import",
    shortcut: "U",
    group: "research",
    width: "normal",
    defaultOpen: false,
  },
  {
    id: "python",
    icon: "🐍",
    label: "Python Bridge",
    shortcut: "Y",
    group: "research",
    width: "normal",
    defaultOpen: false,
  },
  {
    id: "pickplace",
    icon: "📦",
    label: "Pick & Place",
    shortcut: "X",
    group: "control",
    width: "normal",
    defaultOpen: false,
  },
  {
    id: "multirobot",
    icon: "🦾",
    label: "Multi-Robot",
    shortcut: "M",
    group: "control",
    width: "normal",
    defaultOpen: false,
  },
  {
    id: "ros2",
    icon: "📡",
    label: "ROS2 Bridge",
    shortcut: "R",
    group: "research",
    width: "normal",
    defaultOpen: false,
  },
  {
    id: "sensors",
    icon: "🔬",
    label: "Sensor Sim",
    shortcut: "N",
    group: "research",
    width: "normal",
    defaultOpen: false,
  },
  {
    id: "benchmark",
    icon: "🏁",
    label: "Benchmark",
    shortcut: "B",
    group: "research",
    width: "normal",
    defaultOpen: false,
  },
];

// ─── Default Panel Order ──────────────────────────────────────────────────────

export const DEFAULT_PANEL_ORDER = PANEL_REGISTRY.map((p) => p.id);

// ─── Helper Functions ─────────────────────────────────────────────────────────

export function getPanelById(id: string): PanelDefinition | undefined {
  return PANEL_REGISTRY.find((p) => p.id === id);
}

export function getPanelsByGroup(group: GroupId): PanelDefinition[] {
  return PANEL_REGISTRY.filter((p) => p.group === group);
}

export function getPanelWidth(id: string): number {
  const panel = getPanelById(id);
  if (!panel) return 320;
  return PANEL_WIDTHS[panel.width];
}
