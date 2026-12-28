import { expect, test, type Page } from "@playwright/test";
import { jsonFile } from "../fixtures/timeline";
import { makePhoto, setDate, uploadJson, uploadPhoto } from "./helpers";

const INTRO = "예시 기록과 예시 그림입니다. 파일을 올리면 바뀌어요.";

/** 2026-03-13(기존보다 일찍 끝남)과 2026-03-15를 담은 두 번째 파일. 좌표는 지어낸 값이다. */
function secondFile() {
  const move = (date: string, from: string, to: string, meters: number) => ({
    startTime: `${date}T${from}:00.000+09:00`,
    endTime: `${date}T${to}:00.000+09:00`,
    startTimeTimezoneUtcOffsetMinutes: 540,
    activity: {
      start: { latLng: "10.0000°, 20°" },
      end: { latLng: "10.0300°, 20°" },
      distanceMeters: meters,
      topCandidate: { type: "FLYING" },
    },
  });
  return jsonFile(
    { semanticSegments: [move("2026-03-13", "06:00", "07:00", 99_000), move("2026-03-15", "10:00", "11:00", 5000)] },
    "second.json",
  );
}

async function expectFirstScreen(page: Page) {
  await expect(page.locator("#status")).toHaveText(INTRO);
  await expect(page.locator("#jname")).toHaveText("Android, iPhone 모두 가능");
  await expect(page.locator("#lastRecord")).toHaveCount(0);
}

test("records survive a reload, and a photo alone is enough to make the image", async ({ page }) => {
  await page.goto("./");
  await uploadJson(page, jsonFile(), /Android 기록 3일/);
  await expect(page.locator("#lastRecord")).toHaveText("마지막 기록: 2026. 3. 14");

  await page.reload();

  await expect(page.locator("#jname")).toHaveText("저장된 기록 3일");
  await expect(page.locator("#lastRecord")).toHaveText("마지막 기록: 2026. 3. 14");
  await expect(page.locator("#date")).toHaveValue("2026-03-14");
  await expect(page.locator("#status")).toHaveText("2026. 3. 14 토요일 기록");
  await setDate(page, "2026-03-12");
  await uploadPhoto(page, await makePhoto(page));
  const download = page.waitForEvent("download");
  await page.click("#save");
  expect((await download).suggestedFilename()).toBe("이동기록_2026-03-12.jpg");
});

test("uploading again merges by date", async ({ page }) => {
  await page.goto("./");
  await uploadJson(page, jsonFile(), /Android 기록 3일/);

  await uploadJson(page, secondFile(), /Android 기록 2일/);

  await expect(page.locator("#lastRecord")).toHaveText("마지막 기록: 2026. 3. 15");
  await expect(page.locator("#date")).toHaveValue("2026-03-15");
  await expect(page.locator("#bars button")).toHaveCount(4);
  // 3월 13일은 저장된 쪽의 마지막 이동이 더 늦게 끝나므로 그대로 남는다.
  await setDate(page, "2026-03-13");
  await expect(page.locator("#modes")).not.toContainText("비행기");
  await page.reload();
  await expect(page.locator("#jname")).toHaveText("저장된 기록 4일");
});

test("clearing saved records goes back to the first screen and stays cleared", async ({ page }) => {
  await page.goto("./");
  await uploadJson(page, jsonFile(), /Android 기록 3일/);

  await page.click("#clear");

  await expect(page.locator("#status")).toHaveText("저장된 기록을 지웠어요.");
  await expect(page.locator("#lastRecord")).toHaveCount(0);
  await page.reload();
  await expectFirstScreen(page);
});

test("when clearing fails, the app says so instead of claiming the records are gone", async ({ page }) => {
  await page.goto("./");
  await uploadJson(page, jsonFile(), /Android 기록 3일/);
  await expect(page.locator("#lastRecord")).toHaveText("마지막 기록: 2026. 3. 14");
  await page.evaluate(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException("blocked for the test", "SecurityError");
    };
  });

  await page.click("#clear");

  await expect(page.locator("#status")).toHaveText(
    "이 브라우저에서 저장된 기록을 지우지 못했어요. 브라우저 설정에서 이 사이트의 데이터를 지워 주세요.",
  );
  await page.reload();
  await expect(page.locator("#jname")).toHaveText("저장된 기록 3일");
});

test("when the browser has wiped storage, the first screen shows without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./");
  await uploadJson(page, jsonFile(), /Android 기록 3일/);
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.deleteDatabase("trip-log");
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
        request.onblocked = () => resolve();
      }),
  );

  await page.reload();

  await expectFirstScreen(page);
  expect(errors).toEqual([]);
});

test("when storage is blocked, the app still works without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException("blocked for the test", "SecurityError");
    };
  });
  await page.goto("./");
  await expectFirstScreen(page);

  await uploadJson(page, jsonFile(), /Android 기록 3일/);

  await expect(page.locator("#status")).toHaveText("2026. 3. 14 토요일 기록");
  await expect(page.locator("#lastRecord")).toHaveCount(0);
  expect(errors).toEqual([]);
});
