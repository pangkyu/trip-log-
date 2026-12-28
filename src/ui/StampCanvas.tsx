import { useLayoutEffect, useRef, type RefObject } from "react";
import { canvasSize, type Ratio } from "../draw/canvasSize";
import { drawStamp, totalMeters, usedMoves, type DrawOptions, type Photo } from "../draw/draw";
import { km, label } from "../draw/format";
import type { Day } from "../parser/timeline-parser";
import { dragPosition } from "./drag";

export type StampOptions = DrawOptions & { ratio: Ratio };

interface StampCanvasProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  photo: Photo;
  day: Day | undefined;
  options: StampOptions;
  /** 바뀌면 다시 그린다(웹폰트 도착 등). */
  redraw: number;
  onMove: (px: number, py: number) => void;
}

interface DragStart {
  x: number;
  y: number;
  px: number;
  py: number;
}

export function StampCanvas({ canvasRef, photo, day, options, redraw, onMove }: StampCanvasProps) {
  const drag = useRef<DragStart | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const [w, h] = canvasSize(options.ratio, photo);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    drawStamp(ctx, photo, day, options);
  }, [canvasRef, photo, day, options, redraw]);

  const ariaLabel = day
    ? label(day.date) +
      " 이동 거리 " +
      km(totalMeters(usedMoves(day, options.off))) +
      " 킬로미터가 적힌 사진"
    : undefined;

  return (
    <canvas
      id="cv"
      ref={canvasRef}
      role="img"
      aria-label={ariaLabel}
      // 마우스로는 사진을 직접 끌 수 있다. 터치는 페이지 스크롤을 막지 않도록 슬라이더만 쓴다.
      onPointerDown={(e) => {
        if (e.pointerType === "touch") return;
        drag.current = { x: e.clientX, y: e.clientY, px: options.px, py: options.py };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const start = drag.current;
        if (!start) return;
        const c = e.currentTarget;
        const r = c.width / c.clientWidth;
        const s = Math.max(c.width / photo.width, c.height / photo.height) * options.zoom;
        onMove(
          dragPosition(e.clientX - start.x, photo.width * s - c.width, start.px, r),
          dragPosition(e.clientY - start.y, photo.height * s - c.height, start.py, r),
        );
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    />
  );
}
