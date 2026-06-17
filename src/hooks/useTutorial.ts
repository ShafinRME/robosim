/* eslint-disable react-hooks/refs */
import { useState, useCallback, useEffect, useRef } from "react";
import {
  TUTORIALS,
  getTutorialById,
  Tutorial,
  TutorialStep,
} from "@/config/tutorialContent";

// ─── Constants ────────────────────────────────────────────────────────────────

const LS_COMPLETED_KEY = "robosim_completed_tutorials";
const JOINT_CHANGE_THRESHOLD = 2; // degrees

// ─── External state needed for validation ────────────────────────────────────

export interface TutorialValidationContext {
  angles: number[];
  openPanels: Set<string>;
  ikSolved: boolean;
}

// ─── Hook Interface ───────────────────────────────────────────────────────────

export interface UseTutorialReturn {
  activeTutorial: Tutorial | null;
  currentStep: TutorialStep | null;
  stepIndex: number;
  totalSteps: number;
  isStepValid: boolean;
  completedTutorials: Set<string>;
  startTutorial: (tutorialId: string) => void;
  nextStep: () => void;
  prevStep: () => void;
  exitTutorial: () => void;
  isTutorialCompleted: (id: string) => boolean;
}

// ─── localStorage helpers ─────────────────────────────────────────────────────

function loadCompleted(): Set<string> {
  try {
    const saved = localStorage.getItem(LS_COMPLETED_KEY);
    if (!saved) return new Set();
    return new Set(JSON.parse(saved) as string[]);
  } catch {
    return new Set();
  }
}

function saveCompleted(completed: Set<string>): void {
  try {
    localStorage.setItem(LS_COMPLETED_KEY, JSON.stringify([...completed]));
  } catch {
    // ignore
  }
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useTutorial(
  context: TutorialValidationContext,
): UseTutorialReturn {
  const [activeTutorial, setActiveTutorial] = useState<Tutorial | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [completedTutorials, setCompletedTutorials] =
    useState<Set<string>>(loadCompleted);

  // Snapshot of angles when a "joint-change" step starts
  const stepStartAnglesRef = useRef<number[]>([]);

  const currentStep = activeTutorial
    ? (activeTutorial.steps[stepIndex] ?? null)
    : null;
  const totalSteps = activeTutorial ? activeTutorial.steps.length : 0;

  // Take angle snapshot whenever step changes (for joint-change validation)
  useEffect(() => {
    stepStartAnglesRef.current = [...context.angles];
  }, [stepIndex, activeTutorial]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Validation logic ─────────────────────────────────────────────────────

  const isStepValid = (() => {
    if (!currentStep) return false;

    switch (currentStep.validation) {
      case "manual":
        return true;

      case "joint-change": {
        const idx = parseInt(currentStep.validationParam ?? "0", 10);
        const startAngle = stepStartAnglesRef.current[idx] ?? 0;
        const currentAngle = context.angles[idx] ?? 0;
        return Math.abs(currentAngle - startAngle) > JOINT_CHANGE_THRESHOLD;
      }

      case "panel-open": {
        const panelId = currentStep.validationParam ?? "";
        return context.openPanels.has(panelId);
      }

      case "ik-solved":
        return context.ikSolved;

      default:
        return true;
    }
  })();

  // ─── Controls ─────────────────────────────────────────────────────────────

  const startTutorial = useCallback((tutorialId: string) => {
    const tutorial = getTutorialById(tutorialId);
    if (!tutorial) return;
    setActiveTutorial(tutorial);
    setStepIndex(0);
  }, []);

  const nextStep = useCallback(() => {
    if (!activeTutorial) return;

    if (stepIndex >= activeTutorial.steps.length - 1) {
      // Tutorial finished
      setCompletedTutorials((prev) => {
        const next = new Set(prev);
        next.add(activeTutorial.id);
        saveCompleted(next);
        return next;
      });
      setActiveTutorial(null);
      setStepIndex(0);
      return;
    }

    setStepIndex((i) => i + 1);
  }, [activeTutorial, stepIndex]);

  const prevStep = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  const exitTutorial = useCallback(() => {
    setActiveTutorial(null);
    setStepIndex(0);
  }, []);

  const isTutorialCompleted = useCallback(
    (id: string) => completedTutorials.has(id),
    [completedTutorials],
  );

  return {
    activeTutorial,
    currentStep,
    stepIndex,
    totalSteps,
    isStepValid,
    completedTutorials,
    startTutorial,
    nextStep,
    prevStep,
    exitTutorial,
    isTutorialCompleted,
  };
}
