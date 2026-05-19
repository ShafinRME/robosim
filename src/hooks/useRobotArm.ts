import { useRef, useState, useCallback } from "react";
import { RobotConfig, EndEffectorPose } from "@/types/robot";
import { RobotArm, buildRobotArm, setJointAngles } from "@/lib/robotGeometry";
import { computeFK } from "@/lib/forwardKinematics";

const DEFAULT_POSE: EndEffectorPose = {
  x: 0,
  y: 0,
  z: 0,
  roll: 0,
  pitch: 0,
  yaw: 0,
};

export function useRobotArm(config: RobotConfig) {
  const armRef = useRef<RobotArm | null>(null);
  const anglesRef = useRef<number[]>(new Array(config.joints.length).fill(0));

  const [angles, setAngles] = useState<number[]>(
    new Array(config.joints.length).fill(0),
  );

  const [endEffectorPose, setEndEffectorPose] =
    useState<EndEffectorPose>(DEFAULT_POSE);

  const initArm = useCallback(() => {
    const arm = buildRobotArm(config);
    armRef.current = arm;
    setJointAngles(arm, anglesRef.current);

    // Compute initial FK
    const { pose } = computeFK(config, anglesRef.current);
    setEndEffectorPose(pose);

    return arm;
  }, [config]);

  const updateAngle = useCallback(
    (jointIndex: number, value: number) => {
      const newAngles = [...anglesRef.current];
      newAngles[jointIndex] = value;
      anglesRef.current = newAngles;
      setAngles([...newAngles]);

      // Update arm visuals
      if (armRef.current) {
        setJointAngles(armRef.current, newAngles);
      }

      // Recompute FK and update panel
      const { pose } = computeFK(config, newAngles);
      setEndEffectorPose(pose);
    },
    [config],
  );

  const resetAngles = useCallback(() => {
    const zeros = new Array(config.joints.length).fill(0);
    anglesRef.current = zeros;
    setAngles([...zeros]);

    if (armRef.current) {
      setJointAngles(armRef.current, zeros);
    }

    const { pose } = computeFK(config, zeros);
    setEndEffectorPose(pose);
  }, [config]);

  return {
    armRef,
    angles,
    anglesRef,
    endEffectorPose,
    initArm,
    updateAngle,
    resetAngles,
  };
}
