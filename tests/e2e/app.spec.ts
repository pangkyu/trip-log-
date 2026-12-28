import { expect, test } from "@playwright/test";
import { jsonFile } from "../fixtures/timeline";
import { makePhoto, setDate, setRange, uploadJson, uploadPhoto } from "./helpers";

const WEB_FONT_HOSTS = new Set(["fonts.googleapis.com", "fonts.gstatic.com"]);

test("upload JSON, pick a date, add a photo and save", async ({ page }) => {
  await page.goto("./");

  await uploadJson(page, jsonFile(), /Android 기록 3일/);
  await expect(page.locator("#date")).toHaveValue("2026-03-14");
  await setDate(page, "2026-03-13");
  await expect(page.locator("#status")).toHaveText("2026. 3. 13 금요일 기록");
  await uploadPhoto(page, await makePhoto(page));
  const download = page.waitForEvent("download");
  await page.click("#save");

  expect((await download).suggestedFilename()).toBe("이동기록_2026-03-13.jpg");
  await expect(page.locator("#status")).toHaveText("저장했어요.");
});

test("prev/next buttons and monthly bars move between days", async ({ page }) => {
  await page.goto("./");
  await uploadJson(page, jsonFile(), /Android 기록 3일/);

  await page.click("#prev");
  await expect(page.locator("#date")).toHaveValue("2026-03-13");
  await page.locator("#bars button").first().click();
  await expect(page.locator("#date")).toHaveValue("2026-03-12");
  await expect(page.locator("#prev")).toBeDisabled();
  await expect(page.locator("#bars button")).toHaveCount(3);
});

test("a date without records keeps the current day and says so", async ({ page }) => {
  await page.goto("./");
  await uploadJson(page, jsonFile(), /Android 기록 3일/);

  await setDate(page, "2026-03-01");

  await expect(page.locator("#status")).toHaveText("2026. 3. 1 일요일에는 이동 기록이 없어요.");
  await expect(page.locator("#date")).toHaveValue("2026-03-14");
});

test("the worker reports an old Takeout file with a guide message", async ({ page }) => {
  await page.goto("./");

  await page.setInputFiles("#json", jsonFile({ timelineObjects: [] }, "old.json"));

  await expect(page.locator("#status")).toContainText("예전 Takeout 형식입니다");
});

test("the worker reports a truncated JSON file", async ({ page }) => {
  await page.goto("./");
  const truncated = JSON.stringify({ semanticSegments: [{ startTime: "x" }] }).slice(0, 20);

  await page.setInputFiles("#json", { name: "cut.json", mimeType: "application/json", buffer: Buffer.from(truncated) });

  await expect(page.locator("#status")).toHaveText(
    "JSON을 읽지 못했습니다. 내보낸 파일이 잘리지 않았는지 확인해주세요.",
  );
});

test("a new photo resets zoom and position and says the record is still a sample", async ({ page }) => {
  await page.goto("./");
  await setRange(page, "zoom", 2);
  await setRange(page, "px", 0.1);

  await uploadPhoto(page, await makePhoto(page));

  await expect(page.locator("#zoom")).toHaveValue("1");
  await expect(page.locator("#px")).toHaveValue("0.5");
  await expect(page.locator("#status")).toHaveText("사진을 바꿨어요. 이동 기록은 아직 예시입니다.");
});

test("a HEIC photo the browser cannot open shows the HEIC message", async ({ page }) => {
  await page.goto("./");

  await page.setInputFiles("#photo", { name: "IMG_0001.HEIC", mimeType: "image/heic", buffer: Buffer.from("not an image") });

  await expect(page.locator("#status")).toHaveText("이 브라우저는 HEIC 사진을 열지 못해요. JPG로 바꿔서 올려주세요.");
});

test("an iPhone file goes through the worker", async ({ page }) => {
  await page.goto("./");
  const ios = [
    {
      startTime: "2026-03-14T10:00:00.000+09:00",
      endTime: "2026-03-14T10:20:00.000+09:00",
      activity: {
        start: "geo:10.000000,20.000000",
        end: "geo:10.030000,20.000000",
        distanceMeters: "3300",
        topCandidate: { type: "in bus" },
      },
    },
  ];

  await uploadJson(page, jsonFile(ios, "ios.json"), /iPhone 기록 1일/);

  await expect(page.locator("#modes")).toHaveText("대중교통 3.30 km");
});

test("toggling hiding and modes updates the status line", async ({ page }) => {
  await page.goto("./");
  // 300m 안에서 끝나는 짧은 산책: 숨기기를 켜면 그릴 경로가 남지 않는다.
  const json = {
    semanticSegments: [
      {
        startTime: "2026-03-14T09:00:00.000+09:00",
        endTime: "2026-03-14T09:05:00.000+09:00",
        startTimeTimezoneUtcOffsetMinutes: 540,
        activity: {
          start: { latLng: "10.0000°, 20°" },
          end: { latLng: "10.0010°, 20°" },
          distanceMeters: 120,
          topCandidate: { type: "WALKING" },
        },
      },
    ],
  };
  await uploadJson(page, jsonFile(json), /Android 기록 1일/);
  const status = page.locator("#status");
  await expect(status).toHaveText("그릴 경로가 없어요. 짧은 이동이면 300m 숨기기를 꺼 보세요.");

  await page.uncheck("#hide");
  await expect(status).toHaveText("2026. 3. 14 토요일 기록");

  await page.check("#hide");
  await page.uncheck("#m-walk");
  await expect(status).toHaveText("2026. 3. 14 토요일 기록");
});

test.describe("at 360px wide", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("there is no horizontal scroll", async ({ page }) => {
    await page.goto("./");
    await uploadJson(page, jsonFile(), /Android 기록 3일/);

    for (const ratio of ["4:5", "9:16", "원본"]) {
      await page.check(`[id="ratio-${ratio}"]`);
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth, `ratio ${ratio}`).toBeLessThanOrEqual(clientWidth);
    }
  });
});

test("no request leaves the browser after upload, except web fonts", async ({ page, baseURL }) => {
  const outside: string[] = [];
  await page.goto("./");
  page.on("request", (request) => {
    const url = new URL(request.url());
    const local = baseURL && request.url().startsWith(baseURL);
    if (local || url.protocol === "blob:" || url.protocol === "data:" || WEB_FONT_HOSTS.has(url.hostname)) return;
    outside.push(request.url());
  });

  await uploadJson(page, jsonFile(), /Android 기록 3일/);
  await uploadPhoto(page, await makePhoto(page));
  await setDate(page, "2026-03-12");
  await page.check('[id="layout-route"]');
  const download = page.waitForEvent("download");
  await page.click("#save");
  await download;

  expect(outside).toEqual([]);
});
