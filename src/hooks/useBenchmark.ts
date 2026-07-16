/* eslint-disable react-hooks/refs */
import { useState, useCallback, useRef } from "react";
import { RobotConfig } from "@/types/robot";
import {
  BenchmarkReport,
  IKBenchmarkResult,
  WorkspaceBenchmarkResult,
  SmoothnessBenchmarkResult,
  ManipulabilityBenchmarkResult,
  runIKBenchmark,
  runWorkspaceBenchmark,
  runSmoothnessBenchmark,
  runManipulabilityBenchmark,
  buildReport,
  downloadReport,
} from "@/lib/benchmarkRunner";

// ─── Types ────────────────────────────────────────────────────────────────────

export type BenchmarkStatus =
  | "idle"
  | "running_ik"
  | "running_workspace"
  | "running_smoothness"
  | "running_manipulability"
  | "complete";

export interface BenchmarkConfig {
  ikTargetCount: number;
  workspaceSamples: number;
  manipulabilitySamples: number;
  runIK: boolean;
  runWorkspace: boolean;
  runSmoothness: boolean;
  runManipulability: boolean;
}

export interface UseBenchmarkReturn {
  status: BenchmarkStatus;
  isRunning: boolean;
  progress: number; // 0-100
  report: BenchmarkReport | null;
  config: BenchmarkConfig;
  updateConfig: (patch: Partial<BenchmarkConfig>) => void;
  runSuite: () => void;
  runSingle: (
    benchmark: "ik" | "workspace" | "smoothness" | "manipulability",
  ) => void;
  reset: () => void;
  exportReport: () => void;
}

// ─── Default config ───────────────────────────────────────────────────────────

const DEFAULT_CONFIG: BenchmarkConfig = {
  ikTargetCount: 200,
  workspaceSamples: 2000,
  manipulabilitySamples: 500,
  runIK: true,
  runWorkspace: true,
  runSmoothness: true,
  runManipulability: true,
};

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useBenchmark(config: RobotConfig): UseBenchmarkReturn {
  const [status, setStatus] = useState<BenchmarkStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [report, setReport] = useState<BenchmarkReport | null>(null);
  const [benchConfig, setBenchConfig] =
    useState<BenchmarkConfig>(DEFAULT_CONFIG);

  const startTimeRef = useRef<number>(0);
  const ikResultRef = useRef<IKBenchmarkResult | null>(null);
  const workspaceResultRef = useRef<WorkspaceBenchmarkResult | null>(null);
  const smoothnessResultRef = useRef<SmoothnessBenchmarkResult[] | null>(null);
  const manipulabilityResultRef = useRef<ManipulabilityBenchmarkResult | null>(
    null,
  );
  const isRunningRef = useRef(false);

  // ── Reset ──────────────────────────────────────────────────────

  const reset = useCallback(() => {
    isRunningRef.current = false;
    ikResultRef.current = null;
    workspaceResultRef.current = null;
    smoothnessResultRef.current = null;
    manipulabilityResultRef.current = null;
    setStatus("idle");
    setProgress(0);
    setReport(null);
  }, []);

  // ── Finalize report ────────────────────────────────────────────

  const finalizeReport = useCallback(() => {
    const durationMs = performance.now() - startTimeRef.current;
    const newReport = buildReport(
      config,
      ikResultRef.current,
      workspaceResultRef.current,
      smoothnessResultRef.current,
      manipulabilityResultRef.current,
      durationMs,
    );
    setReport(newReport);
    setStatus("complete");
    setProgress(100);
    isRunningRef.current = false;
  }, [config]);

  // ── Run full suite ─────────────────────────────────────────────

  const runSuite = useCallback(() => {
    if (isRunningRef.current) return;
    isRunningRef.current = true;
    startTimeRef.current = performance.now();

    // Reset previous results
    ikResultRef.current = null;
    workspaceResultRef.current = null;
    smoothnessResultRef.current = null;
    manipulabilityResultRef.current = null;
    setReport(null);
    setProgress(0);

    // Count active benchmarks for progress calculation
    const active = [
      benchConfig.runIK,
      benchConfig.runWorkspace,
      benchConfig.runSmoothness,
      benchConfig.runManipulability,
    ].filter(Boolean).length;

    let completed = 0;

    // Blends per-benchmark internal progress (0-100 from onProgress) into
    // the overall suite progress, so the bar moves smoothly during a single
    // long benchmark (e.g. mid-way through 200 IK solves), not just in
    // jumps between benchmarks.
    const reportSlice = (withinPercent: number) => {
      const overall = ((completed + withinPercent / 100) / active) * 100;
      setProgress(Math.round(overall));
    };

    const advance = () => {
      completed++;
      setProgress(Math.round((completed / active) * 100));
    };

    // Chain benchmarks, each yielding internally now via onProgress/await
    // inside benchmarkRunner.ts — the setTimeout here just keeps a beat
    // between benchmark types so status text updates paint first.
    const chain: Array<() => void> = [];

    if (benchConfig.runIK) {
      chain.push(() => {
        setStatus("running_ik");
        setTimeout(async () => {
          ikResultRef.current = await runIKBenchmark(
            config,
            benchConfig.ikTargetCount,
            reportSlice,
          );
          advance();
          if (chain.length > 0) chain.shift()!();
          else finalizeReport();
        }, 50);
      });
    }

    if (benchConfig.runWorkspace) {
      chain.push(() => {
        setStatus("running_workspace");
        setTimeout(async () => {
          workspaceResultRef.current = await runWorkspaceBenchmark(
            config,
            benchConfig.workspaceSamples,
            reportSlice,
          );
          advance();
          if (chain.length > 0) chain.shift()!();
          else finalizeReport();
        }, 50);
      });
    }

    if (benchConfig.runSmoothness) {
      chain.push(() => {
        setStatus("running_smoothness");
        setTimeout(() => {
          smoothnessResultRef.current = runSmoothnessBenchmark();
          advance();
          if (chain.length > 0) chain.shift()!();
          else finalizeReport();
        }, 50);
      });
    }

    if (benchConfig.runManipulability) {
      chain.push(() => {
        setStatus("running_manipulability");
        setTimeout(async () => {
          manipulabilityResultRef.current = await runManipulabilityBenchmark(
            config,
            benchConfig.manipulabilitySamples,
            reportSlice,
          );
          advance();
          if (chain.length > 0) chain.shift()!();
          else finalizeReport();
        }, 50);
      });
    }

    if (chain.length === 0) {
      finalizeReport();
      return;
    }

    // Start the chain
    chain.shift()!();
  }, [config, benchConfig, finalizeReport]);

  // ── Run single benchmark ───────────────────────────────────────

  const runSingle = useCallback(
    (benchmark: "ik" | "workspace" | "smoothness" | "manipulability") => {
      if (isRunningRef.current) return;
      isRunningRef.current = true;
      startTimeRef.current = performance.now();
      setProgress(0);
      setReport(null);

      const statusMap: Record<string, BenchmarkStatus> = {
        ik: "running_ik",
        workspace: "running_workspace",
        smoothness: "running_smoothness",
        manipulability: "running_manipulability",
      };

      setStatus(statusMap[benchmark] as BenchmarkStatus);

      setTimeout(async () => {
        switch (benchmark) {
          case "ik":
            ikResultRef.current = await runIKBenchmark(
              config,
              benchConfig.ikTargetCount,
              setProgress,
            );
            workspaceResultRef.current = null;
            smoothnessResultRef.current = null;
            manipulabilityResultRef.current = null;
            break;
          case "workspace":
            workspaceResultRef.current = await runWorkspaceBenchmark(
              config,
              benchConfig.workspaceSamples,
              setProgress,
            );
            ikResultRef.current = null;
            smoothnessResultRef.current = null;
            manipulabilityResultRef.current = null;
            break;
          case "smoothness":
            smoothnessResultRef.current = runSmoothnessBenchmark();
            ikResultRef.current = null;
            workspaceResultRef.current = null;
            manipulabilityResultRef.current = null;
            break;
          case "manipulability":
            manipulabilityResultRef.current = await runManipulabilityBenchmark(
              config,
              benchConfig.manipulabilitySamples,
              setProgress,
            );
            ikResultRef.current = null;
            workspaceResultRef.current = null;
            smoothnessResultRef.current = null;
            break;
        }
        setProgress(100);
        finalizeReport();
      }, 50);
    },
    [config, benchConfig, finalizeReport],
  );

  // ── Update config ──────────────────────────────────────────────

  const updateConfig = useCallback((patch: Partial<BenchmarkConfig>) => {
    setBenchConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  // ── Export ─────────────────────────────────────────────────────

  const exportReport = useCallback(() => {
    if (report) downloadReport(report);
  }, [report]);

  return {
    status,
    isRunning: isRunningRef.current && status !== "complete",
    progress,
    report,
    config: benchConfig,
    updateConfig,
    runSuite,
    runSingle,
    reset,
    exportReport,
  };
}
