import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const root = new URL("../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const NOTICE = "public/licenses/heic-to.txt";

describe("heic-to license notice (LGPL-3.0)", () => {
  const pinned = JSON.parse(read("package.json")).dependencies["heic-to"] as string;

  it("pins an exact version so the notice matches what is shipped", () => {
    expect(pinned).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("ships the license text with the version and where to get the source", () => {
    expect(existsSync(new URL(NOTICE, root))).toBe(true);
    const notice = read(NOTICE);
    expect(notice).toContain(`heic-to ${pinned}`);
    expect(notice).toContain("https://github.com/hoppergee/heic-to");
    expect(notice).toContain("GNU LESSER GENERAL PUBLIC LICENSE");
  });

  it("names the bundled decoders and includes the GPL text that LGPL-3.0 builds on", () => {
    const notice = read(NOTICE);
    expect(notice).toContain("libheif");
    expect(notice).toContain("libde265");
    expect(notice).toContain("GNU GENERAL PUBLIC LICENSE");
  });

  it("opens the notice in a new tab so work on the page is kept", () => {
    expect(read("src/ui/App.tsx")).toMatch(/href="licenses\/heic-to.txt"\s+target="_blank"\s+rel="noopener"/);
  });

  it("links to the notice from the page", () => {
    expect(read("src/ui/App.tsx")).toContain('href="licenses/heic-to.txt"');
  });
});
