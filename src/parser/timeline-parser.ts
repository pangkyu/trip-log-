/**
 * Google 지도 타임라인 내보내기(Android Timeline.json / iPhone location-history.json)를
 * 하루 단위 이동 기록으로 정규화한다. 의존성이 없고 DOM도 쓰지 않으므로 Web Worker에서 그대로 돌릴 수 있다.
 */

export type Mode =
  | "walk"
  | "run"
  | "bike"
  | "car"
  | "transit"
  | "flight"
  | "other";
export type Point = [lat: number, lng: number];

export interface Move {
  mode: Mode;
  /** epoch ms */
  start: number;
  end: number;
  meters: number;
  path: Point[];
}

export interface Day {
  /** 현지 날짜 YYYY-MM-DD */
  date: string;
  moves: Move[];
  /** 그날 머문 서로 다른 장소 수 */
  places: number;
}

export interface Timeline {
  source: "android" | "ios";
  /** 날짜 오름차순 */
  days: Day[];
}

export class TimelineFormatError extends Error {}

const DAY_MS = 86_400_000;
const MIN_MS = 60_000;

const MODES: Record<string, Mode> = {
  WALKING: "walk",
  ON_FOOT: "walk",
  HIKING: "walk",
  RUNNING: "run",
  CYCLING: "bike",
  ON_BICYCLE: "bike",
  IN_PASSENGER_VEHICLE: "car",
  IN_VEHICLE: "car",
  IN_ROAD_VEHICLE: "car",
  IN_TAXI: "car",
  MOTORCYCLING: "car",
  IN_BUS: "transit",
  IN_TRAIN: "transit",
  IN_SUBWAY: "transit",
  IN_TRAM: "transit",
  IN_FERRY: "transit",
  IN_RAIL_VEHICLE: "transit",
  IN_CABLECAR: "transit",
  IN_FUNICULAR: "transit",
  IN_GONDOLA_LIFT: "transit",
  FLYING: "flight",
};

/** Android 'IN_BUS'와 iPhone 'in bus'를 같은 값으로 취급한다. */
export function toMode(type: unknown): Mode {
  return (
    MODES[
      String(type ?? "")
        .trim()
        .toUpperCase()
        .replace(/[\s-]+/g, "_")
    ] ?? "other"
  );
}

/** "37.1°, 127.1°" / "geo:37.1,127.1" / { latLng } 를 모두 받는다. */
export function toPoint(value: any): Point | null {
  const text = typeof value === "string" ? value : value?.latLng;
  if (typeof text !== "string") return null;
  const m = text.match(/-?\d+(?:\.\d+)?/g);
  if (!m || m.length < 2) return null;
  const lat = Number(m[0]),
    lng = Number(m[1]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
}

export function haversine(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const s1 = Math.sin(((b[0] - a[0]) * rad) / 2);
  const s2 = Math.sin(((b[1] - a[1]) * rad) / 2);
  const h = s1 * s1 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * s2 * s2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function pathLength(path: Point[]): number {
  let sum = 0;
  for (let i = 1; i < path.length; i++) sum += haversine(path[i - 1], path[i]);
  return sum;
}

/** iPhone은 숫자를 문자열로 줄 수 있다. */
function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** 정렬된 배열에서 key(x) >= target 인 첫 위치 */
function lowerBound<T>(
  list: T[],
  target: number,
  key: (x: T) => number,
): number {
  let lo = 0,
    hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (key(list[mid]) < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function stringOffset(iso: string): number | null {
  const m = /([+-])(\d{2}):?(\d{2})$/.exec(iso);
  return m
    ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]))
    : null;
}

/**
 * 어느 날짜에 속하는지는 현지 시각으로 정해야 한다.
 * 오프셋이 없는(Z로 끝나는) 세그먼트는 시간상 가장 가까운 세그먼트의 오프셋을 빌려 쓴다.
 */
function makeOffsetLookup(segments: any[]): (ms: number) => number {
  const byField: { t: number; off: number }[] = [];
  const byString: { t: number; off: number }[] = [];
  for (const s of segments) {
    const t = Date.parse(s?.startTime);
    if (Number.isNaN(t)) continue;
    const field = toNumber(s.startTimeTimezoneUtcOffsetMinutes);
    if (field !== null) byField.push({ t, off: field });
    const str = stringOffset(s.startTime);
    if (str !== null) byString.push({ t, off: str });
  }
  const known = byField.length ? byField : byString;
  known.sort((a, b) => a.t - b.t);
  return (ms) => {
    if (!known.length) return -new Date(ms).getTimezoneOffset();
    const i = lowerBound(known, ms, (k) => k.t);
    const before = known[i - 1],
      after = known[i];
    if (!before) return after.off;
    if (!after) return before.off;
    return ms - before.t <= after.t - ms ? before.off : after.off;
  };
}

function getSegments(json: any): {
  source: Timeline["source"];
  segments: any[];
} {
  if (Array.isArray(json)) return { source: "ios", segments: json };
  if (Array.isArray(json?.semanticSegments))
    return { source: "android", segments: json.semanticSegments };
  if (Array.isArray(json?.locations) || Array.isArray(json?.timelineObjects)) {
    throw new TimelineFormatError(
      '예전 Takeout 형식입니다. 폰에서 "타임라인 데이터 내보내기"로 받은 파일을 올려주세요.',
    );
  }
  throw new TimelineFormatError(
    "타임라인 파일이 아닌 것 같습니다. Timeline.json 또는 location-history.json을 올려주세요.",
  );
}

export function parseTimeline(json: unknown): Timeline {
  const { source, segments } = getSegments(json);
  const offsetAt = makeOffsetLookup(segments);

  // 1) 경로 좌표를 먼저 모은다. iPhone은 경로가 배열 뒤쪽에 몰려 있어 순서를 믿을 수 없다.
  const points: { t: number; p: Point }[] = [];
  for (const s of segments) {
    if (!Array.isArray(s?.timelinePath)) continue;
    const base = Date.parse(s.startTime);
    for (const raw of s.timelinePath) {
      const p = toPoint(raw?.point);
      const minutes = toNumber(raw?.durationMinutesOffsetFromStartTime);
      const t = raw?.time
        ? Date.parse(raw.time)
        : minutes === null
          ? NaN
          : base + minutes * MIN_MS;
      if (p && !Number.isNaN(t)) points.push({ t, p });
    }
  }
  points.sort((a, b) => a.t - b.t);

  const days = new Map<string, { moves: Move[]; places: Set<string> }>();
  const dayOf = (localMs: number) => {
    const date = new Date(localMs).toISOString().slice(0, 10);
    let day = days.get(date);
    if (!day) days.set(date, (day = { moves: [], places: new Set() }));
    return day;
  };
  /** [start, end)를 현지 자정 기준으로 나눠 콜백을 부른다. */
  const splitByDay = (
    start: number,
    end: number,
    fn: (from: number, to: number, localMs: number) => void,
  ) => {
    const off = offsetAt(start) * MIN_MS;
    let from = start;
    do {
      const local = from + off;
      const midnight = (Math.floor(local / DAY_MS) + 1) * DAY_MS - off;
      const to = Math.min(end, midnight);
      fn(from, to, local);
      from = to;
    } while (from < end);
  };

  // 2) 이동과 방문을 날짜별로 나눈다.
  for (const s of segments) {
    const start = Date.parse(s?.startTime),
      end = Date.parse(s?.endTime);
    if (Number.isNaN(start) || Number.isNaN(end) || end < start) continue;

    if (s.activity) {
      const first = toPoint(s.activity.start),
        last = toPoint(s.activity.end);
      const pieces: {
        from: number;
        to: number;
        localMs: number;
        path: Point[];
      }[] = [];
      splitByDay(start, end, (from, to, localMs) => {
        const path: Point[] = [];
        if (from === start && first) path.push(first);
        for (
          let i = lowerBound(points, from, (x) => x.t);
          i < points.length && points[i].t <= to;
          i++
        )
          path.push(points[i].p);
        if (to === end && last) path.push(last);
        pieces.push({ from, to, localMs, path });
      });
      const total = toNumber(s.activity.distanceMeters);
      for (const { from, to, localMs, path } of pieces) {
        // 자정을 넘긴 이동은 거리를 시간 비율로 나눈다.
        const share = end > start ? (to - from) / (end - start) : 1;
        dayOf(localMs).moves.push({
          mode: toMode(s.activity.topCandidate?.type),
          start: from,
          end: to,
          path,
          meters: total === null ? pathLength(path) : total * share,
        });
      }
    } else if (s.visit) {
      // 하위 장소(백화점 안의 매장 등)는 중복이라 세지 않는다.
      if ((toNumber(s.visit.hierarchyLevel) ?? 0) > 0) continue;
      const c = s.visit.topCandidate;
      const at = toPoint(c?.placeLocation);
      const key = c?.placeId ?? c?.placeID ?? at?.join() ?? String(start);
      splitByDay(start, end, (_from, _to, localMs) =>
        dayOf(localMs).places.add(key),
      );
    }
  }

  // 3) 이동 기록 없이 경로만 있는 날은 좌표로 거리를 추정한다.
  const loose = new Map<string, { t: number; p: Point }[]>();
  for (const pt of points) {
    const date = new Date(pt.t + offsetAt(pt.t) * MIN_MS)
      .toISOString()
      .slice(0, 10);
    if (days.get(date)?.moves.length) continue;
    const list = loose.get(date);
    if (list) list.push(pt);
    else loose.set(date, [pt]);
  }
  for (const [date, list] of loose) {
    // 제자리 GPS 흔들림이 거리로 쌓이지 않도록 30m 미만 이동은 버린다.
    const kept = list.filter(
      ((prev: Point | null) => (x: { p: Point }) => {
        if (prev && haversine(prev, x.p) < 30) return false;
        prev = x.p;
        return true;
      })(null),
    );
    if (kept.length < 2) continue;
    const path = kept.map((x) => x.p);
    dayOf(Date.parse(date)).moves.push({
      mode: "other",
      start: kept[0].t,
      end: kept[kept.length - 1].t,
      path,
      meters: pathLength(path),
    });
  }

  return {
    source,
    days: [...days]
      .map(([date, d]) => ({
        date,
        places: d.places.size,
        moves: d.moves.sort((a, b) => a.start - b.start),
      }))
      .sort((a, b) => (a.date < b.date ? -1 : 1)),
  };
}

/**
 * 집·숙소가 드러나지 않도록 그날의 첫 지점과 마지막 지점 주변 좌표를 지운다.
 * 일부 이동만 그릴 때는 dayPaths에 그날 전체 경로를 넘겨야 집 위치를 제대로 찾는다.
 * 가운데가 지워지면 선이 이어지지 않게 여러 조각으로 나눈다.
 */
export function hideEnds(
  paths: Point[][],
  radius: number,
  dayPaths: Point[][] = paths,
): Point[][] {
  const all = paths.filter((p) => p.length);
  if (!all.length || radius <= 0) return all;
  const whole = dayPaths.filter((p) => p.length);
  const lastPath = whole[whole.length - 1];
  const ends = [whole[0][0], lastPath[lastPath.length - 1]];
  const out: Point[][] = [];
  for (const path of all) {
    let run: Point[] = [];
    for (const p of path) {
      if (ends.some((e) => haversine(e, p) < radius)) {
        if (run.length > 1) out.push(run);
        run = [];
      } else run.push(p);
    }
    if (run.length > 1) out.push(run);
  }
  return out;
}
