/**
 * PWA 아이콘(public/icons/*.png)을 만든다. 파란 바탕에 분홍 경로, 흰 출발점과 분홍 도착점.
 * 실행: node scripts/make-icons.mjs  (Playwright의 Chromium으로 캔버스를 그려 PNG로 저장한다)
 */
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../public/icons/", import.meta.url));
const ICONS = [
  { file: "icon-192.png", size: 192, safe: 0.8, round: true },
  { file: "icon-512.png", size: 512, safe: 0.8, round: true },
  // maskable: 기기가 원·둥근 사각형 등으로 잘라내므로 바탕을 꽉 채우고 그림은 가운데 안전 영역에 둔다.
  { file: "icon-maskable-512.png", size: 512, safe: 0.6, round: false },
];

function draw({ size, safe, round }) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const x = c.getContext("2d");
  x.fillStyle = "#0b53b8";
  if (round) {
    x.beginPath();
    x.roundRect(0, 0, size, size, size * 0.22);
    x.fill();
  } else x.fillRect(0, 0, size, size);
  const box = size * safe,
    o = (size - box) / 2;
  const pts = [
    [0.12, 0.82],
    [0.3, 0.62],
    [0.26, 0.4],
    [0.5, 0.3],
    [0.62, 0.52],
    [0.84, 0.18],
  ].map(([px, py]) => [o + px * box, o + py * box]);
  const lw = box * 0.085;
  x.lineCap = x.lineJoin = "round";
  x.strokeStyle = "#ff5c9e";
  x.lineWidth = lw;
  x.beginPath();
  pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)));
  x.stroke();
  for (const [[px, py], fill] of [
    [pts[0], "#fff"],
    [pts[pts.length - 1], "#ff5c9e"],
  ]) {
    x.beginPath();
    x.arc(px, py, lw * 1.1, 0, Math.PI * 2);
    x.fillStyle = fill;
    x.fill();
    x.lineWidth = lw * 0.45;
    x.strokeStyle = "#fff";
    x.stroke();
  }
  return c.toDataURL("image/png");
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const icon of ICONS) {
    const dataUrl = await page.evaluate(draw, icon);
    writeFileSync(OUT + icon.file, Buffer.from(dataUrl.split(",")[1], "base64"));
  }
} finally {
  await browser.close();
}
