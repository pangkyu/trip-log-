import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SHARE_CACHE, SHARE_FIELD, SHARED_FILE_KEY, shareSignal } from "./sharedFile";

const PUBLIC = fileURLToPath(new URL("../../public/", import.meta.url));
const manifest = JSON.parse(readFileSync(PUBLIC + "manifest.webmanifest", "utf-8"));
const serviceWorker = readFileSync(PUBLIC + "sw.js", "utf-8");

describe("shareSignal", () => {
  it("reads the result the service worker left in the address", () => {
    expect(shareSignal("?shared=1")).toBe("file");
    expect(shareSignal("?shared=empty")).toBe("empty");
    expect(shareSignal("?shared=error")).toBe("error");
  });

  it("ignores normal visits and unknown values", () => {
    expect(shareSignal("")).toBeNull();
    expect(shareSignal("?foo=1")).toBeNull();
    expect(shareSignal("?shared=whatever")).toBeNull();
  });
});

describe("web app manifest", () => {
  it("receives JSON files from the Android share sheet with a POST the service worker handles", () => {
    expect(manifest.share_target).toEqual({
      action: "share-target",
      method: "POST",
      enctype: "multipart/form-data",
      params: { files: [{ name: SHARE_FIELD, accept: ["application/json", ".json"] }] },
    });
  });

  it("is installable: standalone with 192px and 512px icons that exist", () => {
    expect(manifest.display).toBe("standalone");
    const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
    expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    for (const icon of manifest.icons as { src: string }[]) expect(existsSync(PUBLIC + icon.src)).toBe(true);
  });

  it("uses relative paths so it works when deployed under a sub-path", () => {
    expect(manifest.start_url).toBe("./");
    expect(manifest.scope).toBe("./");
    for (const icon of manifest.icons as { src: string }[]) expect(icon.src.startsWith("/")).toBe(false);
  });
});

describe("service worker", () => {
  it("uses the same cache, key, field and action as the app and manifest", () => {
    for (const name of [SHARE_CACHE, SHARED_FILE_KEY, SHARE_FIELD, manifest.share_target.action])
      expect(serviceWorker).toContain(`"${name}"`);
  });

  it("never forwards the shared request to the network", () => {
    expect(serviceWorker).not.toMatch(/\bfetch\(/);
  });
});
