import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

/** 앱 아이콘을 macOS sips로 HEIC(200×120)로 바꾼 파일. Chromium은 HEIC를 직접 열지 못한다. */
const heicPhoto = {
  name: "IMG_0001.HEIC",
  mimeType: "image/heic",
  buffer: readFileSync(new URL("../fixtures/photo.heic", import.meta.url)),
};
const WEB_FONT_HOSTS = new Set(["fonts.googleapis.com", "fonts.gstatic.com"]);
const CONVERT_TIMEOUT = 30_000;

test("a HEIC photo is converted in the browser and placed on the stamp", async ({ page }) => {
  await page.goto("./");

  await page.setInputFiles("#photo", heicPhoto);

  await expect(page.locator("#pname")).toHaveText("IMG_0001.HEIC", { timeout: CONVERT_TIMEOUT });
  await expect(page.locator("#status")).toHaveText("사진을 바꿨어요. 이동 기록은 아직 예시입니다.");
  await expect(page.locator(".notice")).toHaveAttribute("data-tone", "info");
});

test("a HEIC photo with a .jpg name and no type is still converted", async ({ page }) => {
  await page.goto("./");

  await page.setInputFiles("#photo", { ...heicPhoto, name: "shared.jpg", mimeType: "" });

  await expect(page.locator("#pname")).toHaveText("shared.jpg", { timeout: CONVERT_TIMEOUT });
  await expect(page.locator(".notice")).toHaveAttribute("data-tone", "info");
});

test("converting a HEIC photo sends nothing off the device", async ({ page, baseURL }) => {
  await page.goto("./");
  const outside: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    const local = request.url().startsWith(baseURL!) || url.protocol === "blob:" || url.protocol === "data:";
    if (!local && !WEB_FONT_HOSTS.has(url.hostname)) outside.push(request.url());
  });

  await page.setInputFiles("#photo", heicPhoto);
  await expect(page.locator("#pname")).toHaveText("IMG_0001.HEIC", { timeout: CONVERT_TIMEOUT });

  expect(outside).toEqual([]);
});

test("a broken HEIC file asks for a JPG instead", async ({ page }) => {
  await page.goto("./");

  await page.setInputFiles("#photo", { ...heicPhoto, buffer: Buffer.from("not an image") });

  await expect(page.locator("#status")).toHaveText("이 HEIC 사진을 열지 못했어요. JPG로 바꿔서 올려주세요.", {
    timeout: CONVERT_TIMEOUT,
  });
  await expect(page.locator(".notice")).toHaveAttribute("data-tone", "warn");
});
