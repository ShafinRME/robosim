import { useState, useEffect, useRef, useCallback } from "react";
import { EndEffectorPose } from "@/types/robot";
import {
  CHALLENGES,
  getChallengeById,
  Challenge,
  ChallengeParams,
} from "@/config/challengeContent";

// ─── Constants ────────────────────────────────────────────────────────────────

const LS_SCORE_KEY = "robosim_challenge_score";

// ─── External state needed for checking ──────────────────────────────────────

export interface ChallengeContext {
  angles: number[];
  endEffectorPose: EndEffectorPose;
  manipulability: number;
}

// ─── Persisted score shape ────────────────────────────────────────────────────

interface ScoreRecord {
  totalSolved: number;
  bestStreak: number;
  currentStreak: number;
}

function loadScore(): ScoreRecord {
  try {
    const saved = localStorage.getItem(LS_SCORE_KEY);
    if (!saved) return { totalSolved: 0, bestStreak: 0, currentStreak: 0 };
    return JSON.parse(saved) as ScoreRecord;
  } catch {
    return { totalSolved: 0, bestStreak: 0, currentStreak: 0 };
  }
}

function saveScore(score: ScoreRecord): void {
  try {
    localStorage.setItem(LS_SCORE_KEY, JSON.stringify(score));
  } catch {
    // ignore
  }
}

// ─── Hook Interface ───────────────────────────────────────────────────────────

export interface UseChallengeReturn {
  activeChallenge: Challenge | null;
  params: ChallengeParams | null;
  progress: number; // 0 → 1
  isSolved: boolean;
  goalText: string;
  score: ScoreRecord;
  startChallenge: (id: string) => void;
  exitChallenge: () => void;
  rerollChallenge: () => void;
  allChallenges: Challenge[];
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useChallenge(context: ChallengeContext): UseChallengeReturn {
  const [activeChallenge, setActiveChallenge] = useState<Challenge | null>(
    null,
  );
  const [params, setParams] = useState<ChallengeParams | null>(null);
  const [progress, setProgress] = useState(0);
  const [isSolved, setIsSolved] = useState(false);
  const [score, setScore] = useState<ScoreRecord>(loadScore);

  // Snapshots taken when challenge starts
  const startAnglesRef = useRef<number[]>([]);
  const initialDistanceRef = useRef(1);
  const initialPitchErrorRef = useRef(1);
  const contextRef = useRef(context);

  useEffect(() => {
    contextRef.current = context;
  }, [context]);

  // ─── Start / reroll / exit ────────────────────────────────────────────────

  const setupChallenge = useCallback((challenge: Challenge) => {
    const newParams = challenge.generateParams();
    setParams(newParams);
    setIsSolved(false);
    setProgress(0);
    startAnglesRef.current = [...contextRef.current.angles];

    if (challenge.type === "reach-target") {
      const { targetX = 0, targetY = 0, targetZ = 0 } = newParams;
      const p = contextRef.current.endEffectorPose;
      initialDistanceRef.current = Math.max(
        0.01,
        Math.sqrt(
          (targetX - p.x) ** 2 + (targetY - p.y) ** 2 + (targetZ - p.z) ** 2,
        ),
      );
    }

    if (challenge.type === "match-orientation") {
      const { targetPitch = 0 } = newParams;
      const p = contextRef.current.endEffectorPose;
      initialPitchErrorRef.current = Math.max(
        1,
        Math.abs(targetPitch - p.pitch),
      );
    }
  }, []);

  const startChallenge = useCallback(
    (id: string) => {
      const challenge = getChallengeById(id);
      if (!challenge) return;
      setActiveChallenge(challenge);
      setupChallenge(challenge);
    },
    [setupChallenge],
  );

  const rerollChallenge = useCallback(() => {
    if (!activeChallenge) return;
    setupChallenge(activeChallenge);
  }, [activeChallenge, setupChallenge]);

  const exitChallenge = useCallback(() => {
    setActiveChallenge(null);
    setParams(null);
    setIsSolved(false);
    setProgress(0);
  }, []);

  // ─── Live check loop ──────────────────────────────────────────────────────

  useEffect(() => {
    if (!activeChallenge || !params || isSolved) return;

    const interval = setInterval(() => {
      const ctx = contextRef.current;
      let newProgress = 0;
      let solved = false;

      if (activeChallenge.type === "reach-target") {
        const {
          targetX = 0,
          targetY = 0,
          targetZ = 0,
          tolerance = 0.1,
        } = params;
        const p = ctx.endEffectorPose;
        const dist = Math.sqrt(
          (targetX - p.x) ** 2 + (targetY - p.y) ** 2 + (targetZ - p.z) ** 2,
        );
        newProgress = 1 - Math.min(1, dist / initialDistanceRef.current);
        solved = dist <= tolerance;
      }

      if (activeChallenge.type === "trigger-singularity") {
        const { manipulabilityThreshold = 0.5 } = params;
        const ratio = ctx.manipulability / manipulabilityThreshold;
        newProgress =
          1 -
          Math.min(1, Math.max(0, ratio - 1) > 0 ? 1 : 1 - Math.min(1, ratio));
        // Simpler: progress rises as manipulability approaches/drops below threshold
        newProgress = Math.max(
          0,
          Math.min(1, 1 - ctx.manipulability / (manipulabilityThreshold * 3)),
        );
        solved = ctx.manipulability < manipulabilityThreshold;
      }

      if (activeChallenge.type === "joint-range-sweep") {
        const { requiredJointDeltaDeg = 30 } = params;
        const start = startAnglesRef.current;
        const movedCount = ctx.angles.filter(
          (a, i) => Math.abs(a - (start[i] ?? 0)) >= requiredJointDeltaDeg,
        ).length;
        newProgress = movedCount / Math.max(1, ctx.angles.length);
        solved = movedCount === ctx.angles.length;
      }

      if (activeChallenge.type === "match-orientation") {
        const { targetPitch = 0, pitchTolerance = 5 } = params;
        const error = Math.abs(targetPitch - ctx.endEffectorPose.pitch);
        newProgress = 1 - Math.min(1, error / initialPitchErrorRef.current);
        solved = error <= pitchTolerance;
      }

      setProgress(Math.max(0, Math.min(1, newProgress)));

      if (solved) {
        setIsSolved(true);
        setScore((prev) => {
          const next: ScoreRecord = {
            totalSolved: prev.totalSolved + 1,
            currentStreak: prev.currentStreak + 1,
            bestStreak: Math.max(prev.bestStreak, prev.currentStreak + 1),
          };
          saveScore(next);
          return next;
        });
      }
    }, 100);

    return () => clearInterval(interval);
  }, [activeChallenge, params, isSolved]);

  // ─── Goal text ────────────────────────────────────────────────────────────

  const goalText =
    activeChallenge && params ? activeChallenge.formatGoal(params) : "";

  return {
    activeChallenge,
    params,
    progress,
    isSolved,
    goalText,
    score,
    startChallenge,
    exitChallenge,
    rerollChallenge,
    allChallenges: CHALLENGES,
  };
}
