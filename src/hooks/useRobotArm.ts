import { useRef, useState, useCallback } from "react";
import { RobotConfig } from "@/types/robot";
import { RobotArm, buildRobotArm, setJointAngles } from "@/lib/robotGeometry";

export function useRobotArm(config: RobotConfig) {
  const armRef = useRef<RobotArm | null>(null);
  const anglesRef = useRef<number[]>(new Array(config.joints.length).fill(0));

  const [angles, setAngles] = useState<number[]>(
    new Array(config.joints.length).fill(0),
  );

  const initArm = useCallback(() => {
    const arm = buildRobotArm(config);
    armRef.current = arm;
    setJointAngles(arm, anglesRef.current);
    return arm;
  }, [config]);

  const updateAngle = useCallback((jointIndex: number, value: number) => {
    const newAngles = [...anglesRef.current];
    newAngles[jointIndex] = value;
    anglesRef.current = newAngles;
    setAngles([...newAngles]);

    if (armRef.current) {
      setJointAngles(armRef.current, newAngles);
    }
  }, []);

  const resetAngles = useCallback(() => {
    const zeros = new Array(config.joints.length).fill(0);
    anglesRef.current = zeros;
    setAngles([...zeros]);
    if (armRef.current) {
      setJointAngles(armRef.current, zeros);
    }
  }, [config.joints.length]);

  return {
    armRef,
    angles,
    anglesRef,
    initArm,
    updateAngle,
    resetAngles,
  };
}
