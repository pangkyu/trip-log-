import { expect, test, type Page } from "@playwright/test";
import { jsonFile } from "../fixtures/timeline";
import {
  makePhoto,
  openReference,
  setDate,
  setRange,
  stableCanvasPng,
  uploadJson,
  uploadPhoto,
} from "./helpers";

/** 같은 JSON·사진·설정을 넣었을 때 프로토타입과 캔버스 픽셀이 같아야 한다. */
interface Scenario {
  name: string;
  date?: string;
  layout?: "bar" | "route" | "number";
  ratio?: "4:5" | "1:1" | "9:16" | "원본";
  title?: string;
  ranges?: Partial<Record<"zoom" | "px" | "py" | "shade", number>>;
  hide?: boolean;
  off?: string[];
}

const SCENARIOS: Scenario[] = [
  { name: "bar layout, 4:5, defaults" },
  { name: "route layout, 1:1, with title", layout: "route", ratio: "1:1", title: "비 오는 날의 산책", date: "2026-03-13" },
  { name: "number layout, 9:16, lighter shade", layout: "number", ratio: "9:16", ranges: { shade: 0.3 } },
  {
    name: "original ratio, zoom and position, hiding off",
    ratio: "원본",
    ranges: { zoom: 1.6, px: 0.2, py: 0.8 },
    hide: false,
    date: "2026-03-12",
  },
  { name: "route layout with car turned off", layout: "route", off: ["car"], date: "2026-03-13" },
  { name: "bar layout with walk turned off", off: ["walk"], date: "2026-03-14", ratio: "9:16" },
];

async function apply(page: Page, s: Scenario): Promise<void> {
  if (s.date) await setDate(page, s.date);
  if (s.layout) await page.check(`[id="layout-${s.layout}"]`);
  if (s.ratio) await page.check(`[id="ratio-${s.ratio}"]`);
  if (s.title) await page.fill("#title", s.title);
  for (const [id, value] of Object.entries(s.ranges ?? {})) await setRange(page, id, value);
  if (s.hide === false) await page.uncheck("#hide");
  for (const mode of s.off ?? []) await page.uncheck(`#m-${mode}`);
  if (s.date) await expect(page.locator("#date")).toHaveValue(s.date);
}

for (const scenario of SCENARIOS) {
  test(`canvas matches the prototype: ${scenario.name}`, async ({ browser }, testInfo) => {
    const context = await browser.newContext();
    const reference = await context.newPage();
    const app = await context.newPage();
    const photo = await makePhoto(app);
    const json = jsonFile();

    await openReference(reference);
    await app.goto(testInfo.project.use.baseURL ?? "/");
    const pngs: string[] = [];
    for (const page of [reference, app]) {
      await uploadJson(page, json, /Android 기록 3일/);
      await uploadPhoto(page, photo);
      await apply(page, scenario);
      pngs.push(await stableCanvasPng(page));
    }
    const [referencePng, appPng] = pngs;

    if (referencePng !== appPng) {
      for (const [name, png] of [
        ["reference.png", referencePng],
        ["app.png", appPng],
      ] as const)
        await testInfo.attach(name, { body: Buffer.from(png.split(",")[1], "base64"), contentType: "image/png" });
    }
    expect(appPng === referencePng, "app canvas should be pixel-identical to the prototype").toBe(true);
    await context.close();
  });
}
