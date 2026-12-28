import { describe, expect, it } from "vitest";
import { isDay } from "./validateDay";

const valid = {
  date: "2026-03-14",
  places: 2,
  moves: [
    {
      mode: "walk",
      start: 1,
      end: 2,
      meters: 300,
      path: [
        [10, 20],
        [10.01, 20],
      ],
    },
  ],
};

describe("isDay", () => {
  it("accepts a well-formed day", () => {
    expect(isDay(valid)).toBe(true);
    expect(isDay({ ...valid, moves: [] })).toBe(true);
  });

  it.each([
    ["null", null],
    ["a string", "2026-03-14"],
    ["a bad date", { ...valid, date: "14/03/2026" }],
    ["missing places", { date: valid.date, moves: valid.moves }],
    ["an unknown mode", { ...valid, moves: [{ ...valid.moves[0], mode: "teleport" }] }],
    ["a non-finite distance", { ...valid, moves: [{ ...valid.moves[0], meters: Number.NaN }] }],
    ["a broken point", { ...valid, moves: [{ ...valid.moves[0], path: [[10]] }] }],
  ])("rejects %s", (_name, value) => {
    expect(isDay(value)).toBe(false);
  });
});
