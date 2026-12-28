import { describe, expect, it } from "vitest";
import type { Day } from "../parser/timeline-parser";
import type { DayStore } from "./dayStore";
import { createSavedDays } from "./savedDays";

const day = (date: string, end = 1): Day => ({
  date,
  places: 0,
  moves: [{ mode: "walk", start: 0, end, meters: 1, path: [] }],
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

/** 호출 순서를 기록하고, 결과를 테스트가 정해 주는 가짜 저장소 */
function fakeStore(initial: Day[] = []) {
  const calls: string[] = [];
  const load = deferred<Day[]>();
  let saveResult: Promise<boolean> = Promise.resolve(true);
  let clearResult: Promise<boolean> = Promise.resolve(true);
  const store: DayStore = {
    load: () => {
      calls.push("load");
      return load.promise;
    },
    save: (days) => {
      calls.push("save:" + days.map((d) => d.date).join(","));
      return saveResult;
    },
    clear: () => {
      calls.push("clear");
      return clearResult;
    },
  };
  return {
    store,
    calls,
    finishLoad: () => load.resolve(initial),
    setSave: (p: Promise<boolean>) => (saveResult = p),
    setClear: (p: Promise<boolean>) => (clearResult = p),
  };
}

describe("createSavedDays", () => {
  it("waits for the saved days before merging a new file", async () => {
    const fake = fakeStore([day("2026-03-01")]);
    const saved = createSavedDays(fake.store);
    void saved.load();

    const merging = saved.merge([day("2026-03-02")]);
    fake.finishLoad();
    const { days, written } = await merging;

    expect(days.map((d) => d.date)).toEqual(["2026-03-01", "2026-03-02"]);
    expect(await written).toBe(true);
    expect(fake.calls).toEqual(["load", "save:2026-03-01,2026-03-02"]);
  });

  it("runs clear only after a pending save finishes", async () => {
    const fake = fakeStore();
    const saved = createSavedDays(fake.store);
    void saved.load();
    fake.finishLoad();
    const slowSave = deferred<boolean>();
    fake.setSave(slowSave.promise);

    const { written } = await saved.merge([day("2026-03-02")]);
    const clearing = saved.clear();
    await Promise.resolve();
    expect(fake.calls).toEqual(["load", "save:2026-03-02"]);
    slowSave.resolve(true);

    expect(await clearing).toBe(true);
    expect(await written).toBe(true);
    expect(fake.calls).toEqual(["load", "save:2026-03-02", "clear"]);
  });

  it("does not bring back cleared days when clear runs before loading finished", async () => {
    const fake = fakeStore([day("2026-03-01")]);
    const saved = createSavedDays(fake.store);
    void saved.load();

    const clearing = saved.clear();
    fake.finishLoad();
    await clearing;
    const { days } = await saved.merge([day("2026-03-05")]);

    expect(days.map((d) => d.date)).toEqual(["2026-03-05"]);
  });

  it("reports when clearing fails", async () => {
    const fake = fakeStore();
    fake.setClear(Promise.resolve(false));
    const saved = createSavedDays(fake.store);
    void saved.load();
    fake.finishLoad();

    expect(await saved.clear()).toBe(false);
  });

  it("keeps working after a failed save", async () => {
    const fake = fakeStore();
    fake.setSave(Promise.resolve(false));
    const saved = createSavedDays(fake.store);
    void saved.load();
    fake.finishLoad();

    const first = await saved.merge([day("2026-03-01")]);
    fake.setSave(Promise.resolve(true));
    const second = await saved.merge([day("2026-03-02")]);

    expect(await first.written).toBe(false);
    expect(await second.written).toBe(true);
    expect(second.days.map((d) => d.date)).toEqual(["2026-03-01", "2026-03-02"]);
  });
});
