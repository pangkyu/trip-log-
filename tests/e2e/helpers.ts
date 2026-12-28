import { expect, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

export const REFERENCE_URL = "http://reference.test/index.html";
const REFERENCE_FILE = fileURLToPath(new URL("../../reference/index.html", import.meta.url));
const STABLE_TRIES = 8;
const SETTLE_MS = 250;

export interface UploadFile {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

/** 프로토타입(reference/index.html)을 http 주소로 연다. 웹폰트는 실제로 받는다. */
export async function openReference(page: Page): Promise<void> {
  await page.route("http://reference.test/**", (route) =>
    route.fulfill({ path: REFERENCE_FILE, contentType: "text/html; charset=utf-8" }),
  );
  await page.goto(REFERENCE_URL);
}

/** 브라우저 캔버스로 테스트용 PNG 사진을 만든다(지어낸 그림). */
export async function makePhoto(page: Page, width = 1600, height = 1200): Promise<UploadFile> {
  const dataUrl = await page.evaluate(
    ([w, h]) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const x = c.getContext("2d") as CanvasRenderingContext2D;
      const g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#3a6ea5");
      g.addColorStop(1, "#f4a261");
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 12; i++) {
        x.fillStyle = `hsl(${i * 30},60%,55%)`;
        x.fillRect((i * w) / 12, h * 0.55 + ((i * 37) % 100), w / 14, h * 0.3);
      }
      return c.toDataURL("image/png");
    },
    [width, height] as const,
  );
  return { name: "photo.png", mimeType: "image/png", buffer: Buffer.from(dataUrl.split(",")[1], "base64") };
}

export async function uploadJson(page: Page, file: UploadFile, expectedHint: RegExp): Promise<void> {
  await page.setInputFiles("#json", file);
  await expect(page.locator("#jname")).toHaveText(expectedHint);
}

export async function uploadPhoto(page: Page, file: UploadFile): Promise<void> {
  await page.setInputFiles("#photo", file);
  await expect(page.locator("#pname")).toHaveText(file.name);
}

/** 슬라이더 값을 바꾼다. React가 값 변경을 알아채도록 기본 setter로 넣고 input 이벤트를 보낸다. */
export async function setRange(page: Page, id: string, value: number): Promise<void> {
  await page.locator(`#${id}`).evaluate((el, v) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(el, String(v));
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, value);
}

/** 날짜 입력을 바꾼다. 프로토타입은 change, React는 input 이벤트를 듣는다. */
export async function setDate(page: Page, date: string): Promise<void> {
  await page.locator("#date").evaluate((el, v) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(el, v);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }, date);
}

/** 웹폰트가 다 들어와 캔버스가 더 바뀌지 않을 때의 PNG */
export async function stableCanvasPng(page: Page): Promise<string> {
  let previous = "";
  for (let i = 0; i < STABLE_TRIES; i++) {
    await page.waitForFunction(() => document.fonts.status === "loaded");
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    const now = await page
      .locator("#cv")
      .evaluate((c) => (c as HTMLCanvasElement).toDataURL("image/png"));
    if (now === previous) return now;
    previous = now;
    await page.waitForTimeout(SETTLE_MS);
  }
  return previous;
}
