/* eslint-disable react-hooks/immutability */
/* eslint-disable react-hooks/refs */
import { useState, useCallback, useRef, useEffect } from "react";
import {
  PickPlaceConfig,
  PickPlaceTarget,
  SequencerState,
  SequenceStep,
  ObjectState,
  buildSequence,
  makeInitialState,
  DEFAULT_PICK_PLACE_CONFIG,
} from "@/lib/pickPlaceSequencer";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UsePickPlaceReturn {
  // Config
  pickPlaceConfig: PickPlaceConfig;
  setPickPos: (pos: PickPlaceTarget) => void;
  setPlacePos: (pos: PickPlaceTarget) => void;

  // State
  sequencerState: SequencerState;
  currentStep: SequenceStep | null;
  isPaused: boolean;

  // Object position for 3D scene
  objectPos: PickPlaceTarget;
  objectState: ObjectState;

  // Controls
  startSequence: () => void;
  pauseSequence: () => void;
  resumeSequence: () => void;
  stopSequence: () => void;
  resetSequence: () => void;

  // IK target driven by sequencer
  sequencerIKTarget: PickPlaceTarget | null;
  isSequencerActive: boolean;

  // Gripper state driven by sequencer
  sequencerGripperOpen: boolean | null;

  // Notify sequencer that IK has converged
  notifyIKSolved: () => void;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function usePickPlace(
  onGripperOpen: () => void,
  onGripperClose: () => void,
  endEffectorPos: PickPlaceTarget,
  defaults?: { pickPos: PickPlaceTarget; placePos: PickPlaceTarget },
): UsePickPlaceReturn {
  // ── Config ────────────────────────────────────────────────────
  const [pickPlaceConfig, setPickPlaceConfig] = useState<PickPlaceConfig>({
    ...DEFAULT_PICK_PLACE_CONFIG,
    pickPos: defaults?.pickPos ?? DEFAULT_PICK_PLACE_CONFIG.pickPos,
    placePos: defaults?.placePos ?? DEFAULT_PICK_PLACE_CONFIG.placePos,
  });

  // ── Sequencer state ───────────────────────────────────────────
  const [sequencerState, setSequencerState] =
    useState<SequencerState>(makeInitialState);

  // ── Object position ───────────────────────────────────────────
  const [objectPos, setObjectPos] = useState<PickPlaceTarget>(
    defaults?.pickPos ?? DEFAULT_PICK_PLACE_CONFIG.pickPos,
  );
  const [objectState, setObjectState] = useState<ObjectState>("at_pick");

  // ── Paused state ──────────────────────────────────────────────
  const [isPaused, setIsPaused] = useState(false);

  // ── Reset positions when robot switches ───────────────────────
  // Must be AFTER objectPos + objectState are declared
  const prevDefaultsRef = useRef(defaults);
  useEffect(() => {
    if (
      defaults &&
      (defaults.pickPos !== prevDefaultsRef.current?.pickPos ||
        defaults.placePos !== prevDefaultsRef.current?.placePos)
    ) {
      prevDefaultsRef.current = defaults;
      setPickPlaceConfig((prev) => ({
        ...prev,
        pickPos: defaults.pickPos,
        placePos: defaults.placePos,
      }));
      setObjectPos(defaults.pickPos);
      setObjectState("at_pick");
    }
  }, [defaults]);

  // ── Internal refs ─────────────────────────────────────────────
  const stepsRef = useRef<SequenceStep[]>([]);
  const stepIndexRef = useRef(-1);
  const isRunningRef = useRef(false);
  const isPausedRef = useRef(false);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ikSolvedRef = useRef(false);
  const waitingForIKRef = useRef(false);
  const endEffectorPosRef = useRef(endEffectorPos);
  const pendingStepRef = useRef<number | null>(null);

  // Keep endEffectorPos ref current
  useEffect(() => {
    endEffectorPosRef.current = endEffectorPos;
  }, [endEffectorPos]);

  // ── Derived ───────────────────────────────────────────────────
  const currentStep =
    stepIndexRef.current >= 0 && stepIndexRef.current < stepsRef.current.length
      ? stepsRef.current[stepIndexRef.current]
      : null;

  const [sequencerIKTarget, setSequencerIKTarget] =
    useState<PickPlaceTarget | null>(null);
  const [sequencerGripperOpen, setSequencerGripperOpen] = useState<
    boolean | null
  >(null);

  // ── Object position tracking ──────────────────────────────────
  // While object is "held", it follows end-effector
  const objectUpdateRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startObjectTracking = useCallback(() => {
    if (objectUpdateRef.current) clearInterval(objectUpdateRef.current);
    objectUpdateRef.current = setInterval(() => {
      setObjectPos({ ...endEffectorPosRef.current });
    }, 16); // ~60fps
  }, []);

  const stopObjectTracking = useCallback(() => {
    if (objectUpdateRef.current) {
      clearInterval(objectUpdateRef.current);
      objectUpdateRef.current = null;
    }
  }, []);

  // ── Step execution ────────────────────────────────────────────

  const executeStep = useCallback(
    (index: number) => {
      if (!isRunningRef.current) return;
      if (index >= stepsRef.current.length) {
        // Sequence complete
        isRunningRef.current = false;
        stepIndexRef.current = -1;
        setSequencerState((prev) => ({
          ...prev,
          isRunning: false,
          currentStepId: "done",
          currentStepIndex: -1,
        }));
        setSequencerIKTarget(null);
        setSequencerGripperOpen(null);
        stopObjectTracking();
        return;
      }

      const step = stepsRef.current[index];
      stepIndexRef.current = index;

      setSequencerState((prev) => ({
        ...prev,
        currentStepId: step.id,
        currentStepIndex: index,
        completedSteps:
          index > 0
            ? [...prev.completedSteps, stepsRef.current[index - 1].id]
            : prev.completedSteps,
      }));

      // Handle object state transitions
      if (step.id === "grip") {
        setObjectState("held");
        startObjectTracking();
      } else if (step.id === "release") {
        setObjectState("at_place");
        stopObjectTracking();
        setObjectPos({ ...pickPlaceConfig.placePos });
      }

      // Handle gripper
      if (step.id === "grip") {
        setSequencerGripperOpen(false);
        onGripperClose();
      } else if (step.id === "release") {
        setSequencerGripperOpen(true);
        onGripperOpen();
      }

      // Steps with no IK target — just wait holdDuration then advance
      if (!step.target) {
        holdTimerRef.current = setTimeout(() => {
          executeStep(index + 1);
        }, step.holdDuration);
        return;
      }

      // Steps with IK target — send target, wait for IK to solve
      setSequencerIKTarget({ ...step.target });
      waitingForIKRef.current = true;
      ikSolvedRef.current = false;

      // Poll for IK solved
      const pollInterval = setInterval(() => {
        if (!isRunningRef.current) {
          clearInterval(pollInterval);
          return;
        }
        if (ikSolvedRef.current) {
          clearInterval(pollInterval);
          waitingForIKRef.current = false;
          holdTimerRef.current = setTimeout(() => {
            // Check if paused before advancing
            if (isPausedRef.current) {
              pendingStepRef.current = index + 1;
              return;
            }
            executeStep(index + 1);
          }, step.holdDuration);
        }
      }, 50);
    },
    [
      pickPlaceConfig,
      onGripperOpen,
      onGripperClose,
      startObjectTracking,
      stopObjectTracking,
    ],
  );

  // ── Public controls ───────────────────────────────────────────

  const startSequenceRef = useRef<(() => void) | null>(null);

  const startSequence = useCallback(() => {
    startSequenceRef.current?.();
  }, []);

  const pauseSequence = useCallback(() => {
    if (!isRunningRef.current || isPausedRef.current) return;
    isPausedRef.current = true;
    setIsPaused(true);
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    // Store current step as pending so resume knows where to continue
    pendingStepRef.current = stepIndexRef.current;
  }, []);

  const resumeSequence = useCallback(() => {
    if (!isPausedRef.current) return;
    isPausedRef.current = false;
    setIsPaused(false);
    const nextStep = pendingStepRef.current;
    pendingStepRef.current = null;
    if (nextStep !== null && isRunningRef.current) {
      // Re-execute current step — arm will re-solve IK to current target
      executeStep(nextStep);
    }
  }, [executeStep]);

  const stopSequence = useCallback(() => {
    isRunningRef.current = false;
    isPausedRef.current = false;
    waitingForIKRef.current = false;
    pendingStepRef.current = null;
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    stopObjectTracking();
    setIsPaused(false);
    setSequencerState((prev) => ({
      ...prev,
      isRunning: false,
      currentStepId: "idle",
      error: "Stopped by user",
    }));
    setSequencerIKTarget(null);
    setSequencerGripperOpen(null);
  }, [stopObjectTracking]);

  const resetSequence = useCallback(() => {
    stopSequence();
    stepIndexRef.current = -1;
    setObjectPos({ ...pickPlaceConfig.pickPos });
    setObjectState("at_pick");
    setSequencerState(makeInitialState());
    setSequencerIKTarget(null);
    setSequencerGripperOpen(null);
  }, [stopSequence, pickPlaceConfig]);

  // Called by page.tsx when IK solver reports solved
  const notifyIKSolved = useCallback(() => {
    if (waitingForIKRef.current) {
      ikSolvedRef.current = true;
    }
  }, []);

  // ── Config setters ────────────────────────────────────────────

  const setPickPos = useCallback((pos: PickPlaceTarget) => {
    setPickPlaceConfig((prev) => ({ ...prev, pickPos: pos }));
    setObjectPos(pos);
  }, []);

  const setPlacePos = useCallback((pos: PickPlaceTarget) => {
    setPickPlaceConfig((prev) => ({ ...prev, placePos: pos }));
  }, []);

  // ── Wire startSequence after executeStep is defined ───────────
  startSequenceRef.current = () => {
    if (isRunningRef.current) return;

    const steps = buildSequence(pickPlaceConfig);
    stepsRef.current = steps;
    stepIndexRef.current = -1;
    isRunningRef.current = true;
    ikSolvedRef.current = false;
    waitingForIKRef.current = false;

    setObjectPos({ ...pickPlaceConfig.pickPos });
    setObjectState("at_pick");

    setSequencerState({
      isRunning: true,
      currentStepId: "idle",
      currentStepIndex: 0,
      totalSteps: steps.length,
      objectState: "at_pick",
      completedSteps: [],
      error: null,
    });

    executeStep(0);
  };

  // ── Cleanup ───────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      stopObjectTracking();
    };
  }, [stopObjectTracking]);

  return {
    pickPlaceConfig,
    setPickPos,
    setPlacePos,
    sequencerState,
    currentStep,
    isPaused,
    objectPos,
    objectState,
    startSequence,
    pauseSequence,
    resumeSequence,
    stopSequence,
    resetSequence,
    sequencerIKTarget,
    isSequencerActive: sequencerState.isRunning,
    sequencerGripperOpen,
    notifyIKSolved,
  };
}
