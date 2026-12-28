import type { Point } from "../parser/timeline-parser";

const ROUTE_COLOR = "#ff5c9e";
const MIN_SPAN = 1e-5;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 경로 묶음을 상자 안에 맞춰 그리고, 출발점(흰색)과 도착점(분홍)을 찍는다. */
export function drawRoute(
  ctx: CanvasRenderingContext2D,
  paths: Point[][],
  { x, y, w, h }: Box,
  lineWidth: number,
): void {
  const all = paths.flat();
  if (all.length < 2) return;
  const lng0 = all[0][1];
  // 날짜 변경선을 넘는 비행
  const fix = (l: number) =>
    l - lng0 > 180 ? l - 360 : l - lng0 < -180 ? l + 360 : l;
  let a = 90,
    b = -90,
    c = Infinity,
    d = -Infinity;
  for (const [la, ln] of all) {
    const l = fix(ln);
    a = Math.min(a, la);
    b = Math.max(b, la);
    c = Math.min(c, l);
    d = Math.max(d, l);
  }
  const k = Math.cos((((a + b) / 2) * Math.PI) / 180);
  const sc = Math.min(
    w / Math.max((d - c) * k, MIN_SPAN),
    h / Math.max(b - a, MIN_SPAN),
  );
  const X = (l: number) => x + w / 2 + (fix(l) - (c + d) / 2) * k * sc;
  const Y = (l: number) => y + h / 2 - (l - (a + b) / 2) * sc;

  ctx.save();
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.strokeStyle = ROUTE_COLOR;
  ctx.lineWidth = lineWidth;
  ctx.shadowColor = "#0006";
  ctx.shadowBlur = lineWidth * 1.2;
  for (const p of paths) {
    ctx.beginPath();
    p.forEach(([la, ln], i) =>
      i ? ctx.lineTo(X(ln), Y(la)) : ctx.moveTo(X(ln), Y(la)),
    );
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  const start = paths[0][0];
  const lastPath = paths[paths.length - 1];
  const end = lastPath[lastPath.length - 1];
  for (const [p, fill] of [
    [start, "#fff"],
    [end, ROUTE_COLOR],
  ] as const) {
    ctx.beginPath();
    ctx.arc(X(p[1]), Y(p[0]), lineWidth * 1.25, 0, 7);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = lineWidth * 0.5;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
  }
  ctx.restore();
}
