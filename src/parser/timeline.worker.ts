/* 수십 MB 파일도 화면이 멈추지 않도록 JSON 파싱은 이 워커에서 한다. */
import { parseTimelineReply, READ_FAILED, type TimelineReply } from "./parseText";

self.onmessage = async (event: MessageEvent<Blob>) => {
  let reply: TimelineReply;
  try {
    reply = parseTimelineReply(await event.data.text());
  } catch {
    reply = { ok: false, error: READ_FAILED };
  }
  self.postMessage(reply);
};
