/**
 * 브라우저 테스트용 타임라인. 좌표는 지어낸 값(위도 10°, 경도 20° 부근의 바다)이고,
 * 2026-03-12 ~ 2026-03-14 사흘을 Android 형식으로 만든다. 같은 입력이면 늘 같은 파일이 나온다.
 */
const OFFSET = "+09:00";
const OFFSET_MINUTES = 540;
const MINUTE_MS = 60_000;
const POINTS_PER_LEG = 6;
const START_HOUR = "09";
const STAY_MINUTES = 45;

interface Leg {
  type: string;
  minutes: number;
  meters: number;
  dLat: number;
  dLng: number;
}

const DAYS: { date: string; legs: Leg[] }[] = [
  {
    date: "2026-03-12",
    legs: [
      { type: "WALKING", minutes: 30, meters: 2100, dLat: 0.012, dLng: 0.006 },
      { type: "IN_SUBWAY", minutes: 20, meters: 9800, dLat: 0.05, dLng: 0.07 },
      { type: "WALKING", minutes: 15, meters: 1100, dLat: -0.004, dLng: 0.008 },
    ],
  },
  {
    date: "2026-03-13",
    legs: [
      { type: "CYCLING", minutes: 40, meters: 8400, dLat: 0.03, dLng: -0.04 },
      { type: "WALKING", minutes: 25, meters: 1900, dLat: 0.01, dLng: 0.002 },
      { type: "IN_PASSENGER_VEHICLE", minutes: 35, meters: 21500, dLat: -0.09, dLng: 0.12 },
    ],
  },
  {
    date: "2026-03-14",
    legs: [
      { type: "WALKING", minutes: 50, meters: 3600, dLat: 0.02, dLng: 0.015 },
      { type: "IN_BUS", minutes: 30, meters: 7200, dLat: 0.04, dLng: -0.03 },
      { type: "RUNNING", minutes: 28, meters: 5100, dLat: -0.02, dLng: -0.03 },
    ],
  },
];

export const FIXTURE_DATES = DAYS.map((d) => d.date);

const latLng = (lat: number, lng: number) => `${lat.toFixed(6)}°, ${lng.toFixed(6)}°`;

/** epoch ms → "2026-03-14T09:00:00.000+09:00" */
function local(ms: number): string {
  return new Date(ms + OFFSET_MINUTES * MINUTE_MS).toISOString().slice(0, 23) + OFFSET;
}

export function fixtureTimeline(): { semanticSegments: unknown[] } {
  const segments: unknown[] = [];
  for (const { date, legs } of DAYS) {
    let at = Date.parse(`${date}T${START_HOUR}:00:00${OFFSET}`);
    let lat = 10,
      lng = 20;
    legs.forEach((leg, i) => {
      const end = at + leg.minutes * MINUTE_MS;
      const start = latLng(lat, lng);
      const path = Array.from({ length: POINTS_PER_LEG }, (_, k) => {
        const f = (k + 1) / (POINTS_PER_LEG + 1);
        const wiggle = Math.sin(f * Math.PI * 2 + i) * 0.002;
        return {
          point: latLng(lat + leg.dLat * f + wiggle, lng + leg.dLng * f - wiggle),
          time: local(at + f * leg.minutes * MINUTE_MS),
        };
      });
      lat += leg.dLat;
      lng += leg.dLng;
      segments.push(
        { startTime: local(at), endTime: local(end), timelinePath: path },
        {
          startTime: local(at),
          endTime: local(end),
          startTimeTimezoneUtcOffsetMinutes: OFFSET_MINUTES,
          activity: {
            start: { latLng: start },
            end: { latLng: latLng(lat, lng) },
            distanceMeters: leg.meters,
            topCandidate: { type: leg.type },
          },
        },
      );
      const leave = end + STAY_MINUTES * MINUTE_MS;
      segments.push({
        startTime: local(end),
        endTime: local(leave),
        startTimeTimezoneUtcOffsetMinutes: OFFSET_MINUTES,
        visit: { hierarchyLevel: 0, topCandidate: { placeId: `${date}-place-${i}` } },
      });
      at = leave;
    });
  }
  return { semanticSegments: segments };
}

export function jsonFile(json: unknown = fixtureTimeline(), name = "fixture.json") {
  return { name, mimeType: "application/json", buffer: Buffer.from(JSON.stringify(json)) };
}
