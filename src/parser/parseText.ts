import {
  parseTimeline,
  TimelineFormatError,
  type Timeline,
} from "./timeline-parser";

export const READ_FAILED =
  "JSON을 읽지 못했습니다. 내보낸 파일이 잘리지 않았는지 확인해주세요.";

export type TimelineReply =
  | { ok: true; timeline: Timeline }
  | { ok: false; error: string };

/**
 * 워커가 받은 파일 내용을 파싱해 화면에 보낼 답으로 바꾼다.
 * 형식 오류는 파서의 안내 문구를, 그 밖의 오류(빈 파일, 잘린 JSON 등)는 공통 문구를 쓴다.
 */
export function parseTimelineReply(text: string): TimelineReply {
  try {
    return { ok: true, timeline: parseTimeline(JSON.parse(text)) };
  } catch (error: unknown) {
    return {
      ok: false,
      error: error instanceof TimelineFormatError ? error.message : READ_FAILED,
    };
  }
}
