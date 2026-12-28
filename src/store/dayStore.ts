/**
 * 파싱 결과(Day[])만 이 브라우저의 IndexedDB에 둔다. 원본 JSON과 사진은 저장하지 않는다.
 * 브라우저가 저장소를 비우거나 막을 수 있으므로(특히 iPhone Safari) 실패해도 오류를 내지 않는다:
 * 읽기 실패는 빈 기록, 쓰기·지우기 실패는 false.
 */
import type { Day } from "../parser/timeline-parser";
import { isDay } from "./validateDay";

const DB_NAME = "trip-log";
const DB_VERSION = 1;
const STORE = "days";

export interface DayStore {
  load(): Promise<Day[]>;
  save(days: readonly Day[]): Promise<boolean>;
  clear(): Promise<boolean>;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let gaveUp = false;
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE))
        request.result.createObjectStore(STORE, { keyPath: "date" });
    };
    request.onsuccess = () => {
      const db = request.result;
      // 막혀서 포기한 뒤 늦게 열리면 그 연결은 쓰지 않고 닫는다.
      if (gaveUp) return db.close();
      // 다른 탭이 새 버전으로 올리려 하면 이 연결이 막지 않게 닫는다.
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      gaveUp = true;
      reject(new Error("IndexedDB blocked"));
    };
  });
}

function finished(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** db를 열어 fn을 돌리고 닫는다. indexedDB가 없거나 막혀 있으면 예외가 난다. */
async function withDb<T>(fn: (db: IDBDatabase) => Promise<T>): Promise<T> {
  const db = await openDb();
  try {
    return await fn(db);
  } finally {
    db.close();
  }
}

async function readAll(db: IDBDatabase): Promise<Day[]> {
  const tx = db.transaction(STORE, "readonly");
  const request = tx.objectStore(STORE).getAll();
  await finished(tx);
  const rows: unknown[] = request.result;
  return rows.filter(isDay).sort((a, b) => (a.date < b.date ? -1 : 1));
}

async function replaceAll(db: IDBDatabase, days: readonly Day[]): Promise<void> {
  const tx = db.transaction(STORE, "readwrite");
  const store = tx.objectStore(STORE);
  store.clear();
  for (const day of days) store.put(day);
  await finished(tx);
}

async function clearAll(db: IDBDatabase): Promise<void> {
  const tx = db.transaction(STORE, "readwrite");
  tx.objectStore(STORE).clear();
  await finished(tx);
}

export const indexedDbDayStore: DayStore = {
  load: () => withDb(readAll).catch(() => []),
  save: (days) =>
    withDb((db) => replaceAll(db, days)).then(
      () => true,
      () => false,
    ),
  clear: () =>
    withDb(clearAll).then(
      () => true,
      () => false,
    ),
};
