import { useState, useCallback } from "react";
import { RobotConfig } from "@/types/robot";
import { ROBOTS, DEFAULT_ROBOT } from "@/config/robots";

export interface RobotSwitcherState {
  activeRobotId: string;
  activeRobot: RobotConfig;
  allRobots: RobotConfig[];
}

export function useRobotSwitcher(onSwitch: (config: RobotConfig) => void) {
  const [activeRobotId, setActiveRobotId] = useState<string>(DEFAULT_ROBOT);

  const allRobots = Object.values(ROBOTS);
  const activeRobot = ROBOTS[activeRobotId] ?? ROBOTS[DEFAULT_ROBOT];

  const selectRobot = useCallback(
    (id: string) => {
      if (id === activeRobotId) return;
      if (!ROBOTS[id]) return;

      setActiveRobotId(id);
      onSwitch(ROBOTS[id]);
    },
    [activeRobotId, onSwitch],
  );

  return {
    activeRobotId,
    setActiveRobotId,
    activeRobot,
    allRobots,
    selectRobot,
  };
}
