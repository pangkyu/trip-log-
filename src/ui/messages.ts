import { usedMoves, visiblePaths, type DrawOptions } from "../draw/draw";
import { label, shortDate } from "../draw/format";
import type { Day } from "../parser/timeline-parser";

/** 화면 아래 상태 줄과 빈 상태에 쓰는 문구 */
export const MSG = {
  intro: "예시 기록과 예시 그림입니다. 파일을 올리면 바뀌어요.",
  reading: "타임라인을 읽는 중…",
  noMoves: "이동 기록이 있는 날을 찾지 못했습니다.",
  photoSwapped: "사진을 바꿨어요. 이동 기록은 아직 예시입니다.",
  saved: "저장했어요.",
  saveFailed: "저장하지 못했어요. 미리보기를 길게 누르거나 오른쪽 클릭해 저장해 보세요.",
  noRoute: "그릴 경로가 없어요. 짧은 이동이면 300m 숨기기를 꺼 보세요.",
  noMovesOnDay: "이 날은 이동 기록이 없어요.",
  jsonHint: "Android, iPhone 모두 가능",
  photoHint: "JPG, PNG, HEIC",
  convertingHeic: "HEIC 사진을 여는 중…",
  cleared: "저장된 기록을 지웠어요.",
  shareFailed: "공유받은 파일을 읽지 못했어요. '타임라인 JSON' 상자로 올려 주세요.",
  clearFailed:
    "이 브라우저에서 저장된 기록을 지우지 못했어요. 브라우저 설정에서 이 사이트의 데이터를 지워 주세요.",
} as const;

export function lastRecordText(date: string): string {
  return "마지막 기록: " + shortDate(date);
}

export function storedCount(count: number): string {
  return "저장된 기록 " + count.toLocaleString() + "일";
}

export function noRecordOn(date: string): string {
  return label(date) + "에는 이동 기록이 없어요.";
}

export function recordCount(source: "android" | "ios", count: number): string {
  return (source === "ios" ? "iPhone" : "Android") + " 기록 " + count.toLocaleString() + "일";
}

/** 날짜·수단·숨기기가 바뀌었을 때 보여줄 상태 문구 */
export function dayStatus(day: Day, o: DrawOptions): string {
  const list = usedMoves(day, o.off);
  const paths = visiblePaths(day, list, o.hide);
  return list.length && !paths.length && o.layout !== "number"
    ? MSG.noRoute
    : label(day.date) + " 기록";
}
