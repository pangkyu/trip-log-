import { describe, expect, it } from "vitest";
import { parseTimelineReply, READ_FAILED } from "./parseText";

describe("parseTimelineReply", () => {
  it("returns the timeline for a valid file", () => {
    const reply = parseTimelineReply('{"semanticSegments": []}');

    expect(reply).toEqual({ ok: true, timeline: { source: "android", days: [] } });
  });

  it("shows the read error for an empty file", () => {
    expect(parseTimelineReply("")).toEqual({ ok: false, error: READ_FAILED });
  });

  it("shows the read error for truncated JSON", () => {
    const truncated = '{"semanticSegments": [{"startTime": "2026-03-14T09:00:00.000+09:00", "endTi';

    expect(parseTimelineReply(truncated)).toEqual({ ok: false, error: READ_FAILED });
  });

  it("shows the Takeout guide for an old Takeout file", () => {
    const reply = parseTimelineReply('{"locations": []}');

    expect(reply.ok).toBe(false);
    if (!reply.ok) expect(reply.error).toContain("예전 Takeout 형식입니다");
  });

  it("shows the not-a-timeline message for other JSON", () => {
    const reply = parseTimelineReply('{"hello": "world"}');

    expect(reply.ok).toBe(false);
    if (!reply.ok) expect(reply.error).toContain("타임라인 파일이 아닌 것 같습니다");
  });
});
