import { useRef, useState, useCallback, useEffect } from "react";

export interface Position {
  x: number;
  y: number;
}

export function useDraggable(initialPos: Position) {
  const [pos, setPos] = useState<Position>(initialPos);
  const dragging = useRef(false);
  const offset = useRef<Position>({ x: 0, y: 0 });
  const posRef = useRef(pos);

  useEffect(() => {
    posRef.current = pos;
  }, [pos]);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    dragging.current = true;

    // Use current actual pos from ref — not stale closure
    offset.current = {
      x: e.clientX - posRef.current.x,
      y: e.clientY - posRef.current.y,
    };

    const onMouseMove = (ev: MouseEvent) => {
      if (!dragging.current) return;
      const newPos = {
        x: ev.clientX - offset.current.x,
        y: ev.clientY - offset.current.y,
      };
      setPos(newPos);
      posRef.current = newPos;
    };

    const onMouseUp = () => {
      dragging.current = false;
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  }, []);

  return { pos, onMouseDown };
}
