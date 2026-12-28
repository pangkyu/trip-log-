import { describe, expect, it } from "vitest";
import type { Day, Move, Point } from "../parser/timeline-parser";
import { canvasSize } from "./canvasSize";
import { totalMeters, usedMoves, visiblePaths } from "./draw";
import { dur, km, label } from "./format";

const move = (mode: Move["mode"], meters: number, path: Point[]): Move => ({
  mode,
  meters,
  path,
  start: 0,
  end: 0,
});

const walkFromHome: Point[] = [
  [10, 20],
  [10.0005, 20],
  [10.01, 20],
  [10.02, 20],
];
const carTrip: Point[] = [
  [10.02, 20],
  [10.05, 20],
];
const day: Day = {
  date: "2026-03-14",
  places: 2,
  moves: [move("walk", 2000, walkFromHome), move("car", 3500, carTrip)],
};

describe("usedMoves / totalMeters", () => {
  it("leaves out turned-off modes", () => {
    const list = usedMoves(day, ["car"]);

    expect(list.map((m) => m.mode)).toEqual(["walk"]);
    expect(totalMeters(list)).toBe(2000);
    expect(totalMeters(usedMoves(day, []))).toBe(5500);
  });
});

describe("visiblePaths", () => {
  it("hides the area around home using the whole day even when only some modes are drawn", () => {
    const list = usedMoves(day, ["car"]);

    expect(visiblePaths(day, list, true)).toEqual([
      [
        [10.01, 20],
        [10.02, 20],
      ],
    ]);
  });

  it("keeps the full route when hiding is off", () => {
    expect(visiblePaths(day, usedMoves(day, ["car"]), false)).toEqual([walkFromHome]);
  });
});

describe("canvasSize", () => {
  it("uses fixed sizes for fixed ratios", () => {
    const photo = { width: 4000, height: 3000 };

    expect(canvasSize("4:5", photo)).toEqual([1080, 1350]);
    expect(canvasSize("1:1", photo)).toEqual([1080, 1080]);
    expect(canvasSize("9:16", photo)).toEqual([1080, 1920]);
  });

  it("keeps the photo ratio for 원본, up to 2160px on the long side and at most 2x", () => {
    expect(canvasSize("원본", { width: 1200, height: 1500 })).toEqual([1728, 2160]);
    expect(canvasSize("원본", { width: 500, height: 400 })).toEqual([1000, 800]);
  });
});

describe("format", () => {
  it("formats km with fewer decimals as the number grows", () => {
    expect(km(1234)).toBe("1.23");
    expect(km(12345)).toBe("12.3");
    expect(km(123456)).toBe("123");
  });

  it("formats durations", () => {
    expect(dur(65 * 60_000)).toBe("1시간 5분");
    expect(dur(42 * 60_000)).toBe("42분");
    expect(dur(0)).toBe("0분");
  });

  it("formats a date with the weekday", () => {
    expect(label("2026-03-14")).toBe("2026. 3. 14 토요일");
  });
});
