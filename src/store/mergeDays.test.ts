import { describe, expect, it } from "vitest";
import type { Day } from "../parser/timeline-parser";
import { mergeDays } from "./mergeDays";

const HOUR_MS = 3_600_000;

/** 그날 마지막 이동이 lastEndHour시에 끝나는 기록 */
function day(date: string, lastEndHour: number, meters = 1000): Day {
  const base = Date.parse(`${date}T00:00:00Z`);
  return {
    date,
    places: 1,
    moves: [
      { mode: "walk", start: base + 8 * HOUR_MS, end: base + 9 * HOUR_MS, meters: 500, path: [] },
      {
        mode: "bike",
        start: base + (lastEndHour - 1) * HOUR_MS,
        end: base + lastEndHour * HOUR_MS,
        meters,
        path: [],
      },
    ],
  };
}

describe("mergeDays", () => {
  it("keeps saved dates that are not in the new file", () => {
    const saved = [day("2026-03-01", 18), day("2026-03-02", 18)];
    const incoming = [day("2026-03-03", 18)];

    const merged = mergeDays(saved, incoming);

    expect(merged.map((d) => d.date)).toEqual(["2026-03-01", "2026-03-02", "2026-03-03"]);
  });

  it("uses the new file's day when its last move ends later", () => {
    const saved = [day("2026-03-02", 12, 111)];
    const incoming = [day("2026-03-02", 20, 222)];

    const [merged] = mergeDays(saved, incoming);

    expect(merged.moves[1].meters).toBe(222);
  });

  it("keeps the saved day when its last move ends later", () => {
    const saved = [day("2026-03-02", 20, 111)];
    const incoming = [day("2026-03-02", 12, 222)];

    const [merged] = mergeDays(saved, incoming);

    expect(merged.moves[1].meters).toBe(111);
  });

  it("uses the new file's day when both last moves end at the same time", () => {
    const saved = [day("2026-03-02", 18, 111)];
    const incoming = [day("2026-03-02", 18, 222)];

    const [merged] = mergeDays(saved, incoming);

    expect(merged.moves[1].meters).toBe(222);
  });

  it("returns days sorted by date without changing the inputs", () => {
    const saved = [day("2026-03-05", 18), day("2026-03-01", 18)];
    const incoming = [day("2026-03-03", 18)];
    const savedCopy = structuredClone(saved);

    const merged = mergeDays(saved, incoming);

    expect(merged.map((d) => d.date)).toEqual(["2026-03-01", "2026-03-03", "2026-03-05"]);
    expect(saved).toEqual(savedCopy);
  });

  it("uses only the new file when nothing is saved", () => {
    const incoming = [day("2026-03-03", 18)];

    expect(mergeDays([], incoming)).toEqual(incoming);
  });
});
