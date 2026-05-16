"use client";

import dynamic from "next/dynamic";

const SimulatorCanvas = dynamic(
  () => import("@/components/simulator/SimulatorCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a]">
        <div className="text-center">
          <div className="mb-4 text-4xl font-bold text-[#7F77DD]">RoboSim</div>
          <p className="text-gray-400 animate-pulse">Loading 3D Engine...</p>
        </div>
      </div>
    ),
  },
);

export default function Home() {
  return (
    <main
      style={{
        width: "100%",
        height: "100vh",
        overflow: "hidden",
        background: "#0a0a0a",
      }}
    >
      <SimulatorCanvas />
    </main>
  );
}
