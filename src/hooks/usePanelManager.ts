import { useState, useEffect, useCallback } from "react";
import {
  PANEL_REGISTRY,
  DEFAULT_PANEL_ORDER,
  getPanelById,
} from "@/config/panelRegistry";

// ─── Constants ────────────────────────────────────────────────────────────────

const LS_ORDER_KEY = "robosim_panel_order";
const LS_OPEN_KEY = "robosim_open_panels";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UsePanelManagerReturn {
  panelOrder: string[];
  openPanels: Set<string>;
  activePanel: string | null;
  togglePanel: (id: string) => void;
  closePanel: (id: string) => void;
  closeAll: () => void;
  reorderPanels: (newOrder: string[]) => void;
  resetOrder: () => void;
  isPanelOpen: (id: string) => boolean;
}

// ─── localStorage helpers ─────────────────────────────────────────────────────

function loadOrder(): string[] {
  try {
    const saved = localStorage.getItem(LS_ORDER_KEY);
    if (!saved) return DEFAULT_PANEL_ORDER;
    const parsed = JSON.parse(saved) as string[];
    // Validate — ensure all current panels are present
    const allIds = new Set(DEFAULT_PANEL_ORDER);
    const savedIds = new Set(parsed);
    // Add any new panels not in saved order
    const missing = DEFAULT_PANEL_ORDER.filter((id) => !savedIds.has(id));
    // Remove any panels that no longer exist
    const valid = parsed.filter((id) => allIds.has(id));
    return [...valid, ...missing];
  } catch {
    return DEFAULT_PANEL_ORDER;
  }
}

function saveOrder(order: string[]): void {
  try {
    localStorage.setItem(LS_ORDER_KEY, JSON.stringify(order));
  } catch {
    // Silently ignore localStorage errors
  }
}

function loadOpenPanels(): Set<string> {
  try {
    const saved = localStorage.getItem(LS_OPEN_KEY);
    if (!saved) return new Set();
    const parsed = JSON.parse(saved) as string[];
    return new Set(parsed);
  } catch {
    return new Set();
  }
}

function saveOpenPanels(open: Set<string>): void {
  try {
    localStorage.setItem(LS_OPEN_KEY, JSON.stringify([...open]));
  } catch {
    // Silently ignore
  }
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function usePanelManager(): UsePanelManagerReturn {
  const [panelOrder, setPanelOrder] = useState<string[]>(loadOrder);
  const [openPanels, setOpenPanels] = useState<Set<string>>(loadOpenPanels);
  const [activePanel, setActivePanel] = useState<string | null>(null);

  // ─── Toggle panel open/close ──────────────────────────────────────────────

  const togglePanel = useCallback((id: string) => {
    setOpenPanels((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        setActivePanel((a) => (a === id ? null : a));
      } else {
        next.add(id);
        setActivePanel(id);
      }
      saveOpenPanels(next);
      return next;
    });
  }, []);

  const closePanel = useCallback((id: string) => {
    setOpenPanels((prev) => {
      const next = new Set(prev);
      next.delete(id);
      saveOpenPanels(next);
      return next;
    });
    setActivePanel((a) => (a === id ? null : a));
  }, []);

  const closeAll = useCallback(() => {
    setOpenPanels(new Set());
    setActivePanel(null);
    saveOpenPanels(new Set());
  }, []);

  // ─── Reorder icons ────────────────────────────────────────────────────────

  const reorderPanels = useCallback((newOrder: string[]) => {
    setPanelOrder(newOrder);
    saveOrder(newOrder);
  }, []);

  const resetOrder = useCallback(() => {
    setPanelOrder(DEFAULT_PANEL_ORDER);
    saveOrder(DEFAULT_PANEL_ORDER);
  }, []);

  // ─── isPanelOpen helper ───────────────────────────────────────────────────

  const isPanelOpen = useCallback(
    (id: string) => openPanels.has(id),
    [openPanels],
  );

  // ─── Keyboard shortcuts ───────────────────────────────────────────────────

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      // Escape closes active panel
      if (e.key === "Escape") {
        if (activePanel) closePanel(activePanel);
        return;
      }

      // Find panel by shortcut key
      const panel = PANEL_REGISTRY.find(
        (p) => p.shortcut.toLowerCase() === e.key.toLowerCase(),
      );
      if (panel) {
        e.preventDefault();
        togglePanel(panel.id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activePanel, closePanel, togglePanel]);

  return {
    panelOrder,
    openPanels,
    activePanel,
    togglePanel,
    closePanel,
    closeAll,
    reorderPanels,
    resetOrder,
    isPanelOpen,
  };
}
