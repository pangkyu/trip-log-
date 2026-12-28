import type { Mode } from "../parser/timeline-parser";

export const MODE_LABEL: Record<Mode, string> = {
  walk: "걷기",
  run: "달리기",
  bike: "자전거",
  car: "자동차",
  transit: "대중교통",
  flight: "비행기",
  other: "기타",
};

const WEEKDAYS = "일월화수목금토";
const MINUTE_MS = 60_000;

/** 미터를 km 문자열로: 10 미만은 소수 둘째 자리, 100 미만은 첫째 자리, 그 이상은 정수. */
export function km(meters: number): string {
  const k = meters / 1000;
  return k >= 100 ? Math.round(k).toLocaleString() : k.toFixed(k < 10 ? 2 : 1);
}

/** 밀리초를 "1시간 5분" / "42분"으로. */
export function dur(ms: number): string {
  const minutes = Math.round(ms / MINUTE_MS);
  const hours = Math.floor(minutes / 60);
  return hours ? hours + "시간 " + (minutes % 60) + "분" : minutes + "분";
}

/** "2026-03-14" → "2026. 3. 14" */
export function shortDate(date: string): string {
  const [y, m, n] = date.split("-").map(Number);
  return y + ". " + m + ". " + n;
}

/** "2026-03-14" → "2026. 3. 14 토요일" */
export function label(date: string): string {
  const [y, m, n] = date.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(y, m - 1, n).getDay()];
  return y + ". " + m + ". " + n + " " + weekday + "요일";
}
