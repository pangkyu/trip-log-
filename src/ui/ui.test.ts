import { describe, expect, it } from "vitest";
import type { DrawOptions } from "../draw/draw";
import type { Day } from "../parser/timeline-parser";
import { hasHeicBrand, isHeic } from "../photo/loadPhoto";
import { dragPosition } from "./drag";
import { dayStatus, lastRecordText, MSG, noRecordOn, recordCount, storedCount } from "./messages";

const options: DrawOptions = {
  layout: "bar",
  off: [],
  title: "",
  zoom: 1,
  px: 0.5,
  py: 0.5,
  shade: 0.65,
  hide: true,
};
// 300m 안에서 끝나는 짧은 산책: 숨기기를 켜면 그릴 경로가 남지 않는다.
const shortWalk: Day = {
  date: "2026-03-14",
  places: 1,
  moves: [
    {
      mode: "walk",
      start: 0,
      end: 600_000,
      meters: 150,
      path: [
        [10, 20],
        [10.0005, 20],
        [10.001, 20],
      ],
    },
  ],
};

describe("dayStatus", () => {
  it("suggests turning off hiding when nothing is left to draw", () => {
    expect(dayStatus(shortWalk, options)).toBe(MSG.noRoute);
  });

  it("shows the day label when the route is visible or not drawn", () => {
    expect(dayStatus(shortWalk, { ...options, hide: false })).toBe("2026. 3. 14 토요일 기록");
    expect(dayStatus(shortWalk, { ...options, layout: "number" })).toBe("2026. 3. 14 토요일 기록");
  });
});

describe("messages", () => {
  it("names the source and the number of days", () => {
    expect(recordCount("ios", 12)).toBe("iPhone 기록 12일");
    expect(recordCount("android", 3)).toBe("Android 기록 3일");
  });

  it("explains a date without records", () => {
    expect(noRecordOn("2026-03-14")).toBe("2026. 3. 14 토요일에는 이동 기록이 없어요.");
  });

  it("shows the last saved date as YYYY. M. D and the saved day count", () => {
    expect(lastRecordText("2026-03-04")).toBe("마지막 기록: 2026. 3. 4");
    expect(storedCount(1234)).toBe("저장된 기록 1,234일");
  });
});

describe("dragPosition", () => {
  it("moves the photo against the drag and stays within 0 to 1", () => {
    expect(dragPosition(50, 1000, 0.5, 2)).toBeCloseTo(0.4);
    expect(dragPosition(-5000, 1000, 0.5, 2)).toBe(1);
    expect(dragPosition(5000, 1000, 0.5, 2)).toBe(0);
  });

  it("does not move when the photo does not overflow", () => {
    expect(dragPosition(50, 0, 0.3, 2)).toBe(0.3);
  });
});

describe("isHeic", () => {
  it("detects HEIC/HEIF by name or type", () => {
    expect(isHeic({ name: "IMG_0001.HEIC", type: "" })).toBe(true);
    expect(isHeic({ name: "photo", type: "image/heif" })).toBe(true);
    expect(isHeic({ name: "photo.jpg", type: "image/jpeg" })).toBe(false);
  });
});

describe("hasHeicBrand", () => {
  const header = (brand: string) => new Uint8Array([0, 0, 0, 24, ...new TextEncoder().encode("ftyp" + brand)]);

  it("recognises HEIC/HEIF by the file's first bytes, whatever its name", () => {
    for (const brand of ["heic", "heix", "hevc", "hevx", "mif1", "msf1", "heif"]) {
      expect(hasHeicBrand(header(brand))).toBe(true);
    }
  });

  it("rejects other files", () => {
    expect(hasHeicBrand(header("avif"))).toBe(false);
    expect(hasHeicBrand(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe(false);
    expect(hasHeicBrand(new Uint8Array([1, 2, 3]))).toBe(false);
  });
});
