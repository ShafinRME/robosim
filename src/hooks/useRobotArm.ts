import { useRef, useState, useCallback } from "react";
import { RobotConfig, EndEffectorPose } from "@/types/robot";
import { DHRobotArm, buildDHRobotArm } from "@/lib/dhGeometry";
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
  const armRef = useRef<DHRobotArm | null>(null);
  const anglesRef = useRef<number[]>(new Array(config.joints.length).fill(0));
  const [angles, setAngles] = useState<number[]>(
    new Array(config.joints.length).fill(0),
  );
  const [endEffectorPose, setEndEffectorPose] =
    useState<EndEffectorPose>(DEFAULT_POSE);

  const initArm = useCallback(() => {
    const arm = buildDHRobotArm(config);
    armRef.current = arm;
    arm.updatePose(anglesRef.current);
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
      if (armRef.current) {
        armRef.current.updatePose(newAngles);
      }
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
      armRef.current.updatePose(zeros);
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
