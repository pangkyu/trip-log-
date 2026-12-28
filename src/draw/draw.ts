/**
 * 사진 위에 하루 이동 기록을 얹는다. React와 무관한 순수 Canvas 2D 코드로,
 * reference/index.html의 draw()를 그대로 옮겼다(캔버스 크기는 호출하는 쪽에서 canvasSize로 맞춘다).
 */
import {
  hideEnds,
  type Day,
  type Mode,
  type Move,
  type Point,
} from "../parser/timeline-parser";
import { dur, km, label, MODE_LABEL } from "./format";
import { drawRoute } from "./route";

export type Layout = "bar" | "route" | "number";

export const LAYOUT_LABEL: Record<Layout, string> = {
  bar: "하단 바",
  route: "경로 크게",
  number: "숫자만",
};

/** 집·숙소 위치를 가리기 위해 지우는 출발지·도착지 주변 반경 */
export const HIDE_RADIUS_M = 300;

export const FONT_EN = '"Barlow Condensed","IBM Plex Sans KR",sans-serif';
export const FONT_KR = '"IBM Plex Sans KR",sans-serif';

/** 기준 해상도(가로 1080px)에서의 크기. 실제 크기는 u를 곱한다. */
const BASE_WIDTH = 1080;
const MARGIN = 64;

export interface DrawOptions {
  layout: Layout;
  /** 거리에서 뺄 이동 수단 */
  off: readonly Mode[];
  title: string;
  zoom: number;
  /** 사진 위치 0~1 */
  px: number;
  py: number;
  /** 어둡게 0~1 */
  shade: number;
  hide: boolean;
}

export type Photo = CanvasImageSource & { width: number; height: number };

export interface DrawResult {
  list: Move[];
  paths: Point[][];
}

export function usedMoves(day: Day, off: readonly Mode[]): Move[] {
  return day.moves.filter((m) => !off.includes(m.mode));
}

export function totalMeters(list: readonly Move[]): number {
  return list.reduce((s, m) => s + m.meters, 0);
}

/** 그릴 경로. 일부 수단만 그릴 때도 집 위치는 그날 전체 경로로 찾는다. */
export function visiblePaths(day: Day, list: readonly Move[], hide: boolean): Point[][] {
  return hideEnds(
    list.map((x) => x.path),
    hide ? HIDE_RADIUS_M : 0,
    day.moves.map((x) => x.path),
  ).filter((p) => p.length > 1);
}

function text(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  font: string,
  weight: number,
  align: CanvasTextAlign = "left",
  max?: number,
): number {
  ctx.font = weight + " " + size + "px " + font;
  ctx.textAlign = align;
  if (max) {
    const w = ctx.measureText(s).width;
    if (w > max) ctx.font = weight + " " + (size * max) / w + "px " + font;
  }
  ctx.fillText(s, x, y);
  return ctx.measureText(s).width;
}

function drawPhoto(ctx: CanvasRenderingContext2D, photo: Photo, o: DrawOptions): void {
  const { width: W, height: H } = ctx.canvas;
  const s = Math.max(W / photo.width, H / photo.height) * o.zoom;
  const pw = photo.width * s,
    ph = photo.height * s;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(photo, (W - pw) * o.px, (H - ph) * o.py, pw, ph);
}

function drawShade(ctx: CanvasRenderingContext2D, o: DrawOptions, u: number): void {
  const { width: W, height: H } = ctx.canvas;
  const big = o.layout === "route";
  const tall = big ? H : Math.min(H, 620 * u);
  const q = ctx.createLinearGradient(0, H - tall, 0, H);
  q.addColorStop(0, big ? "rgba(6,14,32," + o.shade * 0.55 + ")" : "rgba(6,14,32,0)");
  q.addColorStop(1, "rgba(6,14,32," + Math.min(1, o.shade * 1.25) + ")");
  ctx.fillStyle = q;
  ctx.fillRect(0, H - tall, W, tall);
}

/** 맨 아래 줄: 이동 시간 / 들른 장소 / 가장 많이 쓴 수단 */
function drawStats(
  ctx: CanvasRenderingContext2D,
  day: Day,
  list: readonly Move[],
  m: number,
  u: number,
): void {
  const { width: W, height: H } = ctx.canvas;
  const by: Partial<Record<Mode, number>> = {};
  for (const x of list) by[x.mode] = (by[x.mode] ?? 0) + x.meters;
  const top = (Object.entries(by) as [Mode, number][]).sort((a, b) => b[1] - a[1])[0];
  const stats: [string, string][] = [
    ["이동 시간", dur(list.reduce((t, x) => t + x.end - x.start, 0))],
    ["들른 장소", day.places + "곳"],
  ];
  if (top) stats.push(["가장 긴 이동", MODE_LABEL[top[0]] + " " + km(top[1]) + " km"]);
  const cw = (W - 2 * m) / 3,
    y = H - m;
  stats.forEach(([k, v], i) => {
    ctx.globalAlpha = 0.8;
    text(ctx, k, m + i * cw, y - 46 * u, 24 * u, FONT_KR, 400);
    ctx.globalAlpha = 1;
    text(ctx, v, m + i * cw, y, 36 * u, FONT_KR, 700, "left", cw - 14 * u);
  });
  ctx.globalAlpha = 0.5;
  ctx.fillRect(m, y - 96 * u, W - 2 * m, 2 * u);
  ctx.globalAlpha = 1;
}

/** 큰 km 숫자와 날짜·문구를 쓰고, 날짜 줄의 y를 돌려준다. */
function drawHeadline(
  ctx: CanvasRenderingContext2D,
  day: Day,
  meters: number,
  o: DrawOptions,
  at: { m: number; u: number; baseline: number; room: number },
): number {
  const { m, u, baseline, room } = at;
  const size = (o.layout === "number" ? 300 : 210) * u,
    n = km(meters);
  ctx.font = "700 " + size + "px " + FONT_EN;
  const nw = ctx.measureText(n).width,
    f = Math.min(1, (room - 110 * u) / nw);
  text(ctx, n, m, baseline, size * f, FONT_EN, 700);
  text(ctx, "km", m + nw * f + 16 * u, baseline, 64 * u, FONT_EN, 600);
  const head = baseline - size * f * 0.74 - 30 * u;
  if (o.title) {
    text(ctx, o.title, m, head, 44 * u, FONT_KR, 700, "left", room);
    text(ctx, label(day.date), m, head - 58 * u, 28 * u, FONT_KR, 400);
  } else text(ctx, label(day.date), m, head, 32 * u, FONT_KR, 600);
  return head;
}

/**
 * ctx.canvas 크기에 맞춰 사진과 기록을 그린다. day가 없으면 사진만 그리고 null을 돌려준다.
 */
export function drawStamp(
  ctx: CanvasRenderingContext2D,
  photo: Photo,
  day: Day | undefined,
  o: DrawOptions,
): DrawResult | null {
  const { width: W, height: H } = ctx.canvas;
  drawPhoto(ctx, photo, o);
  if (!day) return null;
  const u = Math.min(W, H * 1.1) / BASE_WIDTH,
    m = MARGIN * u;
  const list = usedMoves(day, o.off),
    meters = totalMeters(list);
  drawShade(ctx, o, u);
  ctx.fillStyle = "#fff";
  ctx.textBaseline = "alphabetic";
  const paths = visiblePaths(day, list, o.hide);
  drawStats(ctx, day, list, m, u);

  const baseline = H - m - 136 * u,
    box = 300 * u;
  const room =
    o.layout === "bar" && paths.length ? W - 2 * m - box - 30 * u : W - 2 * m;
  const head = drawHeadline(ctx, day, meters, o, { m, u, baseline, room });
  if (o.layout === "bar")
    drawRoute(
      ctx,
      paths,
      { x: W - m - box + 12 * u, y: baseline - box + 12 * u, w: box - 24 * u, h: box - 24 * u },
      9 * u,
    );
  if (o.layout === "route")
    drawRoute(
      ctx,
      paths,
      {
        x: m + 20 * u,
        y: m + 20 * u,
        w: W - 2 * m - 40 * u,
        h: Math.max(60 * u, head - (o.title ? 120 : 60) * u - m - 40 * u),
      },
      14 * u,
    );
  return { list, paths };
}
