/*
 * 서비스 워커: Android 공유 시트로 받은 타임라인 파일을 기기 안에서만 처리한다.
 *
 * - 공유 요청(POST share-target)만 가로챈다. 그 밖의 요청은 건드리지 않는다(오프라인 캐시 없음).
 * - 받은 파일은 서버로 보내지 않는다. 이 기기의 Cache Storage에 잠깐 두고,
 *   앱(src/share/sharedFile.ts)이 읽은 뒤 바로 지운다.
 * - 이름(캐시, 키, 필드, action)은 src/share/sharedFile.ts, public/manifest.webmanifest와 같아야 한다
 *   (src/share/share.test.ts가 확인한다).
 */
const SHARE_ACTION = "share-target";
const SHARE_FIELD = "timeline";
const SHARE_CACHE = "shared-timeline";
const SHARED_FILE_KEY = "shared-timeline.json";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "POST") return;
  const target = new URL(SHARE_ACTION, self.registration.scope);
  const url = new URL(request.url);
  if (url.origin !== target.origin || url.pathname !== target.pathname) return;
  event.respondWith(receiveShare(request));
});

/** 공유받은 파일을 기기 안에 두고, 결과를 주소에 담아 앱으로 돌려보낸다. */
async function receiveShare(request) {
  const back = (result) =>
    Response.redirect(new URL("./?shared=" + result, self.registration.scope).href, 303);
  try {
    const form = await request.formData();
    const file = form.get(SHARE_FIELD);
    if (!(file instanceof File)) return back("empty");
    const cache = await caches.open(SHARE_CACHE);
    await cache.put(
      new URL(SHARED_FILE_KEY, self.registration.scope).href,
      new Response(file, {
        headers: {
          "content-type": file.type || "application/json",
          "x-file-name": encodeURIComponent(file.name),
        },
      }),
    );
    return back("1");
  } catch {
    return back("error");
  }
}
