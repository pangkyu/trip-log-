import type { Day } from "../parser/timeline-parser";

/** 그날 마지막 이동(시작 시각 순으로 마지막)의 end. 이동이 없으면 -Infinity. */
function lastEnd(day: Day): number {
  const last = day.moves[day.moves.length - 1];
  return last ? last.end : -Infinity;
}

/**
 * 저장된 기록과 새 파일의 기록을 날짜별로 합친다.
 * - 새 파일에 없는 날짜는 저장된 쪽을 남긴다.
 * - 같은 날짜는 마지막 이동의 end가 더 늦은 쪽을 쓰고, 같으면 새 파일을 쓴다.
 * 입력은 바꾸지 않고 날짜 오름차순의 새 배열을 돌려준다.
 */
export function mergeDays(saved: readonly Day[], incoming: readonly Day[]): Day[] {
  const byDate = new Map<string, Day>(saved.map((d) => [d.date, d]));
  for (const day of incoming) {
    const old = byDate.get(day.date);
    if (!old || lastEnd(day) >= lastEnd(old)) byDate.set(day.date, day);
  }
  return [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}
