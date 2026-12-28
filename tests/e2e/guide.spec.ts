import { expect, test } from "@playwright/test";
import { jsonFile } from "../fixtures/timeline";
import { uploadJson } from "./helpers";

const ANDROID_UA =
  "Mozilla/5.0 (Linux; Android 15; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";

test.describe("on a PC", () => {
  test("tells the user to export from the phone and lets them switch tabs", async ({ page }) => {
    await page.goto("./");

    const guide = page.locator("#guide");
    await expect(guide).toBeVisible();
    await expect(page.locator("#pcNotice")).toContainText("폰에서 내보내야 해요");
    await expect(page.locator("#tab-android")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#steps-android")).toContainText("타임라인 데이터 내보내기");
    await expect(page.locator("#steps-ios")).toBeHidden();

    await page.click("#tab-ios");

    await expect(page.locator("#tab-ios")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#tab-ios")).toHaveAttribute("tabindex", "0");
    await expect(page.locator("#tab-android")).toHaveAttribute("aria-selected", "false");
    await expect(page.locator("#tab-android")).toHaveAttribute("tabindex", "-1");
    await expect(page.locator("#steps-ios")).toContainText("Google 지도 앱");
    await expect(page.locator("#steps-ios")).toContainText("location-history.json");
    await expect(page.locator("#steps-android")).toBeHidden();
  });

  test("arrow keys move between tabs and wrap around", async ({ page }) => {
    await page.goto("./");
    await page.focus("#tab-android");

    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#tab-ios")).toBeFocused();
    await expect(page.locator("#steps-ios")).toBeVisible();

    await page.keyboard.press("ArrowLeft");
    await expect(page.locator("#tab-android")).toBeFocused();
    await expect(page.locator("#steps-android")).toBeVisible();

    // Tab 키는 선택된 탭에서 단계 목록으로 간다.
    await page.keyboard.press("Tab");
    await expect(page.locator("#steps-android")).toBeFocused();
  });

  test("each tab controls its own step list", async ({ page }) => {
    await page.goto("./");

    for (const phone of ["android", "ios"]) {
      await expect(page.locator(`#tab-${phone}`)).toHaveAttribute("aria-controls", `steps-${phone}`);
      await expect(page.locator(`#steps-${phone}`)).toHaveAttribute("aria-labelledby", `tab-${phone}`);
    }
  });
});

test.describe("on an Android phone", () => {
  test.use({ userAgent: ANDROID_UA });

  test("opens the Android tab first without the PC notice", async ({ page }) => {
    await page.goto("./");

    await expect(page.locator("#tab-android")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#steps-android")).toContainText("설정 앱");
    await expect(page.locator("#steps-android")).toContainText('"타임라인"을 검색');
    await expect(page.locator("#pcNotice")).toHaveCount(0);
  });
});

test.describe("on an iPhone at 360px", () => {
  test.use({ userAgent: IPHONE_UA, viewport: { width: 360, height: 740 } });

  test("opens the iPhone tab first and has no horizontal scroll", async ({ page }) => {
    await page.goto("./");

    await expect(page.locator("#tab-ios")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#steps-ios")).toContainText('버전에 따라 "개인 콘텐츠"');
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
});

test("the guide shows only while there are no saved records", async ({ page }) => {
  await page.goto("./");
  await expect(page.locator("#guide")).toBeVisible();

  await uploadJson(page, jsonFile(), /Android 기록 3일/);
  await expect(page.locator("#guide")).toHaveCount(0);

  await page.reload();
  await expect(page.locator("#jname")).toHaveText("저장된 기록 3일");
  await expect(page.locator("#guide")).toHaveCount(0);

  await page.click("#clear");
  await expect(page.locator("#guide")).toBeVisible();
});

test("the guide still shows when storage is blocked", async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException("blocked for the test", "SecurityError");
    };
  });

  await page.goto("./");

  await expect(page.locator("#guide")).toBeVisible();
});
