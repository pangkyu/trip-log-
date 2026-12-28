import { afterEach, describe, expect, test, vi } from "vitest";
import { SHARE_CACHE, SHARED_FILE_KEY, takeSharedFile } from "./sharedFile";

interface FakeCaches {
  matchedKeys: string[];
  deleted: string[];
}

function stubCaches(response: Response | undefined): FakeCaches {
  const state: FakeCaches = { matchedKeys: [], deleted: [] };
  vi.stubGlobal("caches", {
    open: async () => ({
      match: async (key: string) => {
        state.matchedKeys.push(key);
        return response;
      },
    }),
    delete: async (name: string) => {
      state.deleted.push(name);
      return true;
    },
  });
  return state;
}

function brokenResponse(): Response {
  const response = new Response("{}");
  return Object.assign(response, {
    blob: () => Promise.reject(new Error("read failed")),
  });
}

describe("takeSharedFile", () => {
  afterEach(() => vi.unstubAllGlobals());

  test("looks the file up under the app base, even when the address has no trailing slash", async () => {
    vi.stubGlobal("location", new URL("https://example.test/app"));
    vi.stubEnv("BASE_URL", "/app/");
    const state = stubCaches(undefined);

    await takeSharedFile();

    expect(state.matchedKeys).toEqual([`https://example.test/app/${SHARED_FILE_KEY}`]);
    vi.unstubAllEnvs();
  });

  test("returns the file with its original name and removes it from the cache", async () => {
    vi.stubGlobal("location", new URL("https://example.test/"));
    const headers = { "x-file-name": encodeURIComponent("타임라인.json") };
    const state = stubCaches(new Response('{"a":1}', { headers }));

    const file = await takeSharedFile();

    expect(file?.name).toBe("타임라인.json");
    expect(await file?.text()).toBe('{"a":1}');
    expect(state.deleted).toEqual([SHARE_CACHE]);
  });

  test("removes the cached file even when reading it fails", async () => {
    vi.stubGlobal("location", new URL("https://example.test/"));
    const state = stubCaches(brokenResponse());

    await expect(takeSharedFile()).rejects.toThrow("read failed");
    expect(state.deleted).toEqual([SHARE_CACHE]);
  });

  test("returns null when nothing was shared", async () => {
    vi.stubGlobal("location", new URL("https://example.test/"));
    stubCaches(undefined);

    expect(await takeSharedFile()).toBeNull();
  });
});
