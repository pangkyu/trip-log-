import { expect, test, type Page } from "@playwright/test";
import { fixtureTimeline } from "../fixtures/timeline";

/** 서비스 워커가 이 페이지 범위에서 활성화될 때까지 기다린다. */
async function waitForServiceWorker(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
}

/**
 * Android 공유 시트가 하는 것처럼 share-target으로 multipart POST를 보낸다(페이지 이동).
 * file이 null이면 파일 없이 보낸다.
 */
async function share(page: Page, file: { name: string; text: string } | null): Promise<void> {
  await page.evaluate((f) => {
    const form = document.createElement("form");
    form.method = "POST";
    form.action = "share-target";
    form.enctype = "multipart/form-data";
    if (f) {
      const input = document.createElement("input");
      input.type = "file";
      input.name = "timeline";
      const files = new DataTransfer();
      files.items.add(new File([f.text], f.name, { type: "application/json" }));
      input.files = files.files;
      form.append(input);
    } else {
      const text = document.createElement("input");
      text.name = "title";
      text.value = "no file";
      form.append(text);
    }
    document.body.append(form);
    form.submit();
  }, file);
}

test("a file shared to the app is handled on the device and loaded like an upload", async ({ page }) => {
  await page.goto("./");
  await waitForServiceWorker(page);
  const shareResponse = page.waitForResponse((r) => r.url().endsWith("/share-target"));

  await share(page, { name: "Timeline.json", text: JSON.stringify(fixtureTimeline()) });

  // 공유 요청은 서비스 워커가 답했고, 서버까지 가지 않았다.
  expect((await shareResponse).fromServiceWorker()).toBe(true);
  await expect(page.locator("#jname")).toHaveText("Android 기록 3일");
  await expect(page.locator("#lastRecord")).toHaveText("마지막 기록: 2026. 3. 14");
  // 주소의 ?shared=1과 기기 안에 잠깐 둔 파일은 지워진다.
  await expect(page).toHaveURL((url) => !url.search.includes("shared"));
  await expect.poll(() => page.evaluate(() => caches.has("shared-timeline"))).toBe(false);

  await page.reload();
  await expect(page.locator("#jname")).toHaveText("저장된 기록 3일");
});

test("a share without a file shows a message instead of failing silently", async ({ page }) => {
  await page.goto("./");
  await waitForServiceWorker(page);

  await share(page, null);

  await expect(page.locator("#status")).toHaveText(
    "공유받은 파일을 읽지 못했어요. '타임라인 JSON' 상자로 올려 주세요.",
  );
  await expect(page).toHaveURL((url) => !url.search.includes("shared"));
});

test("a shared old Takeout file shows the same guide as an upload", async ({ page }) => {
  await page.goto("./");
  await waitForServiceWorker(page);

  await share(page, { name: "old.json", text: JSON.stringify({ timelineObjects: [] }) });

  await expect(page.locator("#status")).toContainText("예전 Takeout 형식입니다");
});

test("Chrome sees the app as installable, so it can appear in the share sheet", async ({ page }) => {
  await page.goto("./");
  await waitForServiceWorker(page);
  const cdp = await page.context().newCDPSession(page);

  const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");

  expect(installabilityErrors).toEqual([]);
});
