/**
 * Android 공유 시트로 받은 파일 꺼내기. public/sw.js가 공유 요청을 가로채 파일을 이 기기의
 * Cache Storage에 두고 "?shared=…"로 앱을 연다. 이름은 sw.js·manifest와 같아야 한다(share.test.ts가 확인).
 */
export const SHARE_FIELD = "timeline";
export const SHARE_CACHE = "shared-timeline";
export const SHARED_FILE_KEY = "shared-timeline.json";
const SHARE_PARAM = "shared";
const DEFAULT_NAME = "Timeline.json";

/** file: 파일을 받아 두었음, empty: 파일 없이 공유됨, error: 받는 중 실패, null: 공유로 열리지 않음 */
export type ShareSignal = "file" | "empty" | "error" | null;

export function shareSignal(search: string): ShareSignal {
  const value = new URLSearchParams(search).get(SHARE_PARAM);
  if (value === "1") return "file";
  if (value === "empty" || value === "error") return value;
  return null;
}

/**
 * 받아 둔 파일을 꺼낸다. 없으면 null. 읽기에 실패해도 기기에 남기지 않도록 항상 지운다.
 * 키는 sw.js가 쓰는 registration.scope(= BASE_URL)에 맞춘다. 주소 끝에 "/"가 없어도 같은 키가 된다.
 */
export async function takeSharedFile(): Promise<File | null> {
  if (typeof caches === "undefined") return null;
  const key = new URL(import.meta.env.BASE_URL + SHARED_FILE_KEY, location.href).href;
  try {
    const response = await (await caches.open(SHARE_CACHE)).match(key);
    if (!response) return null;
    const blob = await response.blob();
    const name = decodeURIComponent(response.headers.get("x-file-name") ?? "") || DEFAULT_NAME;
    return new File([blob], name, { type: blob.type });
  } finally {
    await caches.delete(SHARE_CACHE);
  }
}
