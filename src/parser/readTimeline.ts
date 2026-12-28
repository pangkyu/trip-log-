import type { TimelineReply } from "./parseText";
import type { Timeline } from "./timeline-parser";

export const WORKER_FAILED = "파일을 처리하지 못했습니다.";

/** 파일을 워커로 넘겨 파싱한다. 파일은 브라우저 밖으로 나가지 않는다. */
export function readTimeline(file: Blob): Promise<Timeline> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./timeline.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = (event: MessageEvent<TimelineReply>) => {
      worker.terminate();
      const reply = event.data;
      if (reply.ok) resolve(reply.timeline);
      else reject(new Error(reply.error));
    };
    const fail = () => {
      worker.terminate();
      reject(new Error(WORKER_FAILED));
    };
    worker.onerror = fail;
    worker.onmessageerror = fail;
    try {
      worker.postMessage(file);
    } catch {
      fail();
    }
  });
}
