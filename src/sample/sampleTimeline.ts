/**
 * 첫 화면의 예시 기록. 실제 파일과 같은 Android 형식으로 만들어 파서를 그대로 통과시킨다.
 * 좌표는 지어낸 값이고, 오늘 기준 지난 24일을 만든다.
 */
const SAMPLE_DAYS = 24;
const MINUTE_MS = 6e4;
const SEED = 7;

type Leg = [type: string, kmh: number, minutes: number];

export function sampleTimeline(now: Date = new Date()): { semanticSegments: unknown[] } {
  const seg: unknown[] = [];
  const iso = (t: number) => new Date(t).toISOString();
  let r = SEED;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let d = SAMPLE_DAYS; d >= 1; d--) {
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d, 9).getTime();
    let at = base,
      lat = 37.52,
      lng = 126.99,
      a = rnd() * 6;
    const legs: Leg[] = [
      ["WALKING", 4.6, 20 + rnd() * 70],
      ["IN_SUBWAY", 32, 8 + rnd() * 22],
      ["CYCLING", 14, rnd() * 50],
      ["WALKING", 4.6, 25 + rnd() * 60],
    ];
    for (const [type, kmh, min] of legs) {
      const n = Math.max(4, Math.round(min / 2)),
        pts: { point: string; time: string }[] = [],
        km = (kmh * min) / 60,
        s = [lat, lng];
      for (let i = 0; i < n; i++) {
        a += Math.sin(i * 0.6 + d) * 0.38 + (rnd() - 0.5) * 0.5;
        lat += (Math.cos(a) * km) / n / 111;
        lng += (Math.sin(a) * km) / n / 88;
        pts.push({
          point: lat + "°, " + lng + "°",
          time: iso(at + ((i + 1) / (n + 1)) * min * MINUTE_MS),
        });
      }
      const end = at + min * MINUTE_MS,
        off = -new Date(at).getTimezoneOffset();
      seg.push(
        { startTime: iso(at), endTime: iso(end), timelinePath: pts },
        {
          startTime: iso(at),
          endTime: iso(end),
          startTimeTimezoneUtcOffsetMinutes: off,
          activity: {
            start: { latLng: s.join("°, ") + "°" },
            end: { latLng: lat + "°, " + lng + "°" },
            distanceMeters: km * 1000,
            topCandidate: { type },
          },
        },
      );
      at = end + (40 + rnd() * 50) * MINUTE_MS;
      seg.push({
        startTime: iso(end),
        endTime: iso(at),
        startTimeTimezoneUtcOffsetMinutes: off,
        visit: {
          hierarchyLevel: 0,
          topCandidate: { placeId: "p" + Math.floor(rnd() * 9) },
        },
      });
    }
  }
  return { semanticSegments: seg };
}
