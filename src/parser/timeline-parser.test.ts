import { describe, expect, it } from "vitest";
import {
  haversine,
  hideEnds,
  parseTimeline,
  TimelineFormatError,
  toMode,
  toPoint,
  type Point,
} from "./timeline-parser";

// 모든 좌표는 지어낸 값이다(위도 10°, 경도 20° 부근의 바다).
const KST = 540;

describe("parseTimeline: Android Timeline.json", () => {
  const android = {
    semanticSegments: [
      {
        startTime: "2026-03-14T09:00:00.000+09:00",
        endTime: "2026-03-14T09:30:00.000+09:00",
        startTimeTimezoneUtcOffsetMinutes: KST,
        activity: {
          start: { latLng: "10.0000000°, 20.0000000°" },
          end: { latLng: "10.0100000°, 20.0000000°" },
          distanceMeters: 1500,
          topCandidate: { type: "WALKING" },
        },
      },
      {
        startTime: "2026-03-14T09:00:00.000+09:00",
        endTime: "2026-03-14T09:30:00.000+09:00",
        timelinePath: [{ point: "10.0050000°, 20.0000000°", time: "2026-03-14T09:15:00.000+09:00" }],
      },
      {
        startTime: "2026-03-14T09:30:00.000+09:00",
        endTime: "2026-03-14T11:00:00.000+09:00",
        startTimeTimezoneUtcOffsetMinutes: KST,
        visit: {
          hierarchyLevel: 0,
          topCandidate: { placeId: "A", placeLocation: { latLng: "10.01°, 20°" } },
        },
      },
    ],
  };

  it("parses a move with its route and the visited place", () => {
    const { source, days } = parseTimeline(android);

    expect(source).toBe("android");
    expect(days).toHaveLength(1);
    expect(days[0].date).toBe("2026-03-14");
    expect(days[0].places).toBe(1);
    expect(days[0].moves).toHaveLength(1);
    expect(days[0].moves[0]).toMatchObject({
      mode: "walk",
      meters: 1500,
      path: [
        [10, 20],
        [10.005, 20],
        [10.01, 20],
      ],
    });
  });
});

describe("parseTimeline: iPhone location-history.json", () => {
  const ios = [
    {
      startTime: "2026-03-14T10:00:00.000+09:00",
      endTime: "2026-03-14T10:20:00.000+09:00",
      activity: {
        start: "geo:10.000000,20.000000",
        end: "geo:10.020000,20.000000",
        distanceMeters: "2345.5",
        topCandidate: { type: "in bus", probability: "0.9" },
      },
    },
    {
      startTime: "2026-03-14T10:20:00.000+09:00",
      endTime: "2026-03-14T12:00:00.000+09:00",
      visit: { hierarchyLevel: "0", topCandidate: { placeID: "B", placeLocation: "geo:10.02,20" } },
    },
    // iPhone은 경로 세그먼트가 배열 뒤쪽에 몰려 있다.
    {
      startTime: "2026-03-14T10:00:00.000+09:00",
      endTime: "2026-03-14T12:00:00.000+09:00",
      timelinePath: [{ point: "geo:10.010000,20.000000", durationMinutesOffsetFromStartTime: "10" }],
    },
  ];

  it("parses geo: strings, numbers given as strings and routes placed at the end", () => {
    const { source, days } = parseTimeline(ios);

    expect(source).toBe("ios");
    expect(days).toHaveLength(1);
    expect(days[0].places).toBe(1);
    expect(days[0].moves[0]).toMatchObject({
      mode: "transit",
      meters: 2345.5,
      path: [
        [10, 20],
        [10.01, 20],
        [10.02, 20],
      ],
    });
  });

  it("returns no days for an empty array", () => {
    expect(parseTimeline([])).toEqual({ source: "ios", days: [] });
  });
});

describe("parseTimeline: dates in local time", () => {
  it("splits a move that crosses midnight by time share", () => {
    const json = {
      semanticSegments: [
        {
          startTime: "2026-03-14T23:00:00.000+09:00",
          endTime: "2026-03-15T01:00:00.000+09:00",
          startTimeTimezoneUtcOffsetMinutes: KST,
          activity: {
            start: { latLng: "10°, 20°" },
            end: { latLng: "10.02°, 20°" },
            distanceMeters: 2000,
            topCandidate: { type: "IN_PASSENGER_VEHICLE" },
          },
        },
      ],
    };

    const { days } = parseTimeline(json);

    expect(days.map((d) => d.date)).toEqual(["2026-03-14", "2026-03-15"]);
    expect(days[0].moves[0].meters).toBeCloseTo(1000);
    expect(days[1].moves[0].meters).toBeCloseTo(1000);
    expect(days[0].moves[0].end).toBe(Date.parse("2026-03-15T00:00:00+09:00"));
    expect(days[1].moves[0].start).toBe(Date.parse("2026-03-15T00:00:00+09:00"));
  });

  it("puts an early-morning move on the local date even though it is the previous day in UTC", () => {
    const json = {
      semanticSegments: [
        {
          startTime: "2026-03-14T21:30:00.000Z", // 한국 시각 3월 15일 06:30
          endTime: "2026-03-14T22:00:00.000Z",
          startTimeTimezoneUtcOffsetMinutes: KST,
          activity: { distanceMeters: 800, topCandidate: { type: "RUNNING" } },
        },
      ],
    };

    const { days } = parseTimeline(json);

    expect(days).toHaveLength(1);
    expect(days[0].date).toBe("2026-03-15");
    expect(days[0].moves[0].mode).toBe("run");
  });

  it("borrows the offset of the nearest segment when a time ends in Z", () => {
    const ios = [
      {
        startTime: "2026-03-14T21:30:00.000Z",
        endTime: "2026-03-14T22:00:00.000Z",
        activity: { distanceMeters: "800", topCandidate: { type: "walking" } },
      },
      {
        startTime: "2026-03-15T07:00:00.000+09:00",
        endTime: "2026-03-15T08:00:00.000+09:00",
        visit: { hierarchyLevel: "0", topCandidate: { placeID: "C" } },
      },
    ];

    const { days } = parseTimeline(ios);

    expect(days.map((d) => d.date)).toEqual(["2026-03-15"]);
  });
});

describe("parseTimeline: days with a route but no moves", () => {
  it("estimates the distance from coordinates and drops GPS jitter under 30m", () => {
    const json = {
      semanticSegments: [
        {
          startTime: "2026-03-16T10:00:00.000+09:00",
          endTime: "2026-03-16T11:00:00.000+09:00",
          timelinePath: [
            { point: "10.0000°, 20°", time: "2026-03-16T10:00:00.000+09:00" },
            { point: "10.0001°, 20°", time: "2026-03-16T10:10:00.000+09:00" }, // 약 11m 흔들림
            { point: "10.0010°, 20°", time: "2026-03-16T10:20:00.000+09:00" },
            { point: "10.0020°, 20°", time: "2026-03-16T10:30:00.000+09:00" },
          ],
        },
      ],
    };

    const { days } = parseTimeline(json);

    expect(days).toHaveLength(1);
    expect(days[0].date).toBe("2026-03-16");
    const [move] = days[0].moves;
    expect(move.mode).toBe("other");
    expect(move.path).toHaveLength(3);
    expect(move.meters).toBeCloseTo(haversine([10, 20], [10.002, 20]), 3);
  });
});

describe("parseTimeline: places", () => {
  it("does not count sub-places (hierarchyLevel 1 or more)", () => {
    const visit = (id: string, level: number | string, hour: number) => ({
      startTime: `2026-03-14T${String(hour).padStart(2, "0")}:00:00.000+09:00`,
      endTime: `2026-03-14T${String(hour).padStart(2, "0")}:30:00.000+09:00`,
      startTimeTimezoneUtcOffsetMinutes: KST,
      visit: { hierarchyLevel: level, topCandidate: { placeId: id } },
    });
    const json = {
      semanticSegments: [visit("mall", 0, 10), visit("shop", 1, 11), visit("cafe", "2", 12), visit("park", 0, 13)],
    };

    const { days } = parseTimeline(json);

    expect(days[0].places).toBe(2);
  });
});

describe("parseTimeline: errors and unknown data", () => {
  it.each([
    [{ locations: [] }],
    [{ timelineObjects: [] }],
  ])("rejects old Takeout files with a guide message", (json) => {
    expect(() => parseTimeline(json)).toThrow(TimelineFormatError);
    expect(() => parseTimeline(json)).toThrow("예전 Takeout 형식입니다");
  });

  it.each([[{}], [null], ["text"], [42]])("rejects data that is not a timeline", (json) => {
    expect(() => parseTimeline(json)).toThrow("타임라인 파일이 아닌 것 같습니다");
  });

  it("does not crash on missing or odd fields", () => {
    const json = {
      semanticSegments: [
        null,
        1,
        "x",
        {},
        { startTime: "bad", endTime: "bad", activity: {} },
        { startTime: "2026-03-14T10:00:00Z", endTime: "2026-03-14T09:00:00Z", activity: {} },
        { startTime: "2026-03-14T10:00:00Z", timelinePath: [null, { point: 5 }, { point: "geo:999,999" }] },
        { startTime: "2026-03-14T10:00:00Z", endTime: "2026-03-14T11:00:00Z", visit: null },
      ],
    };

    expect(() => parseTimeline(json)).not.toThrow();
  });
});

describe("toMode / toPoint", () => {
  it("treats Android and iPhone activity names the same", () => {
    expect(toMode("IN_BUS")).toBe("transit");
    expect(toMode("in bus")).toBe("transit");
    expect(toMode("on-bicycle")).toBe("bike");
    expect(toMode("UNKNOWN_THING")).toBe("other");
    expect(toMode(undefined)).toBe("other");
  });

  it("reads all coordinate formats and rejects out-of-range values", () => {
    expect(toPoint("10.5°, -20.25°")).toEqual([10.5, -20.25]);
    expect(toPoint("geo:10.5,-20.25")).toEqual([10.5, -20.25]);
    expect(toPoint({ latLng: "10°, 20°" })).toEqual([10, 20]);
    expect(toPoint("geo:95,20")).toBeNull();
    expect(toPoint("nothing")).toBeNull();
    expect(toPoint(undefined)).toBeNull();
  });
});

describe("hideEnds", () => {
  const route: Point[] = [
    [10, 20],
    [10.001, 20], // 출발지에서 약 111m
    [10.01, 20],
    [10.02, 20],
    [10.029, 20], // 도착지에서 약 111m
    [10.03, 20],
  ];

  it("returns paths unchanged when the radius is 0", () => {
    expect(hideEnds([route, []], 0)).toEqual([route]);
  });

  it("removes points within the radius of the first and last point of the day", () => {
    expect(hideEnds([route], 300)).toEqual([
      [
        [10.01, 20],
        [10.02, 20],
      ],
    ]);
  });

  it("splits a path into pieces when the middle passes near an end", () => {
    const loop: Point[] = [
      [10, 20],
      [10.01, 20],
      [10.02, 20],
      [10.0005, 20.0001], // 출발지 근처를 지나감
      [10.01, 20.01],
      [10.02, 20.01],
      [10.05, 20.05],
    ];

    expect(hideEnds([loop], 300)).toEqual([
      [
        [10.01, 20],
        [10.02, 20],
      ],
      [
        [10.01, 20.01],
        [10.02, 20.01],
      ],
    ]);
  });

  it("finds the home position from the whole day when only some moves are drawn", () => {
    const leaveHome: Point[] = [
      [10, 20],
      [10.0005, 20],
      [10.01, 20],
      [10.02, 20],
    ];
    const laterTrip: Point[] = [
      [10.02, 20],
      [10.05, 20],
    ];

    expect(hideEnds([leaveHome], 300, [leaveHome, laterTrip])).toEqual([
      [
        [10.01, 20],
        [10.02, 20],
      ],
    ]);
    // 전체 경로를 넘기지 않으면 일부 경로의 끝을 집으로 잘못 보고 지운다.
    expect(hideEnds([leaveHome], 300)).toEqual([]);
  });
});
