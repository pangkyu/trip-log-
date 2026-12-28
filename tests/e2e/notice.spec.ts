import { devices, expect, test } from "@playwright/test";

const HEIC_MESSAGE = "이 브라우저는 HEIC 사진을 열지 못해요. JPG로 바꿔서 올려주세요.";
const heicFile = { name: "IMG_0001.HEIC", mimeType: "image/heic", buffer: Buffer.from("not an image") };

test.describe("on a phone", () => {
  test.use({ viewport: devices["Pixel 7"].viewport, hasTouch: true });

  test("the file boxes come before the preview, so uploading needs no scrolling past it", async ({ page }) => {
    await page.goto("./");

    const photoBox = await page.locator("label:has(#photo)").boundingBox();
    const preview = await page.locator("#cv").boundingBox();

    expect(photoBox!.y).toBeLessThan(preview!.y);
  });

  test("a warning stays in view wherever the page is scrolled, and can be closed", async ({ page }) => {
    await page.goto("./");
    await page.locator("#save").scrollIntoViewIfNeeded();

    await page.setInputFiles("#photo", heicFile);

    const status = page.locator("#status");
    await expect(status).toHaveText(HEIC_MESSAGE);
    await expect(page.locator(".notice")).toHaveAttribute("data-tone", "warn");
    await expect(status).toBeInViewport();

    await page.getByRole("button", { name: "알림 닫기" }).click();
    await expect(page.locator(".notice")).toHaveAttribute("data-tone", "info");
    await expect(status).toHaveText("");
  });

  test("a warning does not cover the save button at the bottom of the page", async ({ page }) => {
    await page.goto("./");
    await page.setInputFiles("#photo", heicFile);
    await expect(page.locator(".notice")).toHaveAttribute("data-tone", "warn");

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    const save = (await page.locator("#save").boundingBox())!;
    const notice = (await page.locator(".notice").boundingBox())!;
    expect(save.y + save.height).toBeLessThanOrEqual(notice.y);
  });
});

test("closing a warning with the keyboard keeps focus on the page", async ({ page }) => {
  await page.goto("./");
  await page.setInputFiles("#photo", heicFile);

  await page.getByRole("button", { name: "알림 닫기" }).focus();
  await page.keyboard.press("Enter");

  await expect(page.locator("#stage")).toBeFocused();
});

test("a warning is drawn above every control it overlaps", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("./");
  await page.setInputFiles("#photo", heicFile);
  const notice = page.locator(".notice");
  await expect(notice).toHaveAttribute("data-tone", "warn");

  // 경고 바로 밑에 선택 버튼들이 오도록 스크롤한다.
  const box = (await notice.boundingBox())!;
  const chips = (await page.locator("#layout").boundingBox())!;
  await page.mouse.wheel(0, chips.y - box.y);
  await expect(page.locator("#layout")).toBeInViewport();

  const covered = await page.evaluate(() => {
    const n = document.querySelector(".notice")!;
    const r = n.getBoundingClientRect();
    const points = [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => [r.left + r.width * f, r.top + r.height / 2]);
    return points.filter(([x, y]) => !n.contains(document.elementFromPoint(x, y))).length;
  });
  expect(covered).toBe(0);
});

test("ordinary updates stay as a calm caption, without a close button", async ({ page }) => {
  await page.goto("./");

  await expect(page.locator(".notice")).toHaveAttribute("data-tone", "info");
  await expect(page.getByRole("button", { name: "알림 닫기" })).toHaveCount(0);
});

test("on a wide screen the preview stays in view while the controls scroll", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("./");

  await page.waitForFunction(() => document.fonts.status === "loaded");
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(500);

  await expect(page.locator("#cv")).toBeInViewport({ ratio: 0.95 });
});
