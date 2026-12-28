import type { Day } from "../parser/timeline-parser";
import type { DayStore } from "./dayStore";
import { mergeDays } from "./mergeDays";

export interface MergeResult {
  days: Day[];
  /** 저장소에 썼는지. 화면은 이것을 기다리지 않는다. */
  written: Promise<boolean>;
}

export interface SavedDays {
  load(): Promise<Day[]>;
  merge(incoming: readonly Day[]): Promise<MergeResult>;
  clear(): Promise<boolean>;
}

/**
 * 저장소 앞에서 순서를 맞춘다.
 * - 합치기와 지우기는 처음 읽기가 끝난 뒤에 한다(읽기 전에 지워도 옛 기록이 되살아나지 않게).
 * - 쓰기와 지우기는 부른 순서대로 실행한다(지운 뒤에 앞선 저장이 끝나 기록이 되살아나지 않게).
 */
export function createSavedDays(store: DayStore): SavedDays {
  let saved: Day[] = [];
  let ready: Promise<unknown> = Promise.resolve();
  let queue: Promise<unknown> = Promise.resolve();

  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task);
    queue = run;
    return run;
  }

  return {
    load() {
      const loading = store.load().then((days) => {
        saved = days;
        return days;
      });
      ready = loading;
      return loading;
    },
    async merge(incoming) {
      await ready;
      const days = mergeDays(saved, incoming);
      saved = days;
      return { days, written: enqueue(() => store.save(days)) };
    },
    async clear() {
      await ready;
      saved = [];
      return enqueue(() => store.clear());
    },
  };
}
