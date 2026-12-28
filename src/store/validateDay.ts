import type { Day, Mode, Move, Point } from "../parser/timeline-parser";

const MODES: ReadonlySet<string> = new Set<Mode>([
  "walk",
  "run",
  "bike",
  "car",
  "transit",
  "flight",
  "other",
]);
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

function isPoint(v: unknown): v is Point {
  return Array.isArray(v) && v.length === 2 && isNumber(v[0]) && isNumber(v[1]);
}

function isMove(v: unknown): v is Move {
  return (
    isRecord(v) &&
    typeof v.mode === "string" &&
    MODES.has(v.mode) &&
    isNumber(v.start) &&
    isNumber(v.end) &&
    isNumber(v.meters) &&
    Array.isArray(v.path) &&
    v.path.every(isPoint)
  );
}

/** 저장소에서 읽은 값이 Day 모양인지 확인한다(브라우저 저장소도 믿지 않는다). */
export function isDay(v: unknown): v is Day {
  return (
    isRecord(v) &&
    typeof v.date === "string" &&
    DATE_PATTERN.test(v.date) &&
    isNumber(v.places) &&
    Array.isArray(v.moves) &&
    v.moves.every(isMove)
  );
}
