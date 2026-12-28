import { describe, expect, it, vi } from "vitest";
import { saveImage, type SaveEnv } from "./saveImage";

const canvasWith = (blob: Blob | null) => ({
  toBlob: (cb: BlobCallback) => cb(blob),
});
const jpeg = new Blob(["jpeg"], { type: "image/jpeg" });

function env(overrides: Partial<SaveEnv> = {}): SaveEnv {
  return {
    isTouch: () => false,
    canShare: () => true,
    share: vi.fn(async () => {}),
    download: vi.fn(),
    ...overrides,
  };
}

describe("saveImage", () => {
  it("downloads a JPG named after the date on a computer", async () => {
    const e = env();

    const outcome = await saveImage(canvasWith(jpeg), "2026-03-14", e);

    expect(outcome).toBe("downloaded");
    expect(e.download).toHaveBeenCalledWith(jpeg, "이동기록_2026-03-14.jpg");
    expect(e.share).not.toHaveBeenCalled();
  });

  it("opens the share sheet on a phone that can share files", async () => {
    const e = env({ isTouch: () => true });

    const outcome = await saveImage(canvasWith(jpeg), "2026-03-14", e);

    expect(outcome).toBe("shared");
    const data = vi.mocked(e.share).mock.calls[0][0];
    expect(data.files?.[0].name).toBe("이동기록_2026-03-14.jpg");
    expect(e.download).not.toHaveBeenCalled();
  });

  it("falls back to download on a phone that cannot share files", async () => {
    const e = env({ isTouch: () => true, canShare: () => false });

    expect(await saveImage(canvasWith(jpeg), "2026-03-14", e)).toBe("downloaded");
    expect(e.download).toHaveBeenCalled();
  });

  it("treats closing the share sheet as cancelled", async () => {
    const abort = new DOMException("closed", "AbortError");
    const e = env({ isTouch: () => true, share: async () => Promise.reject(abort) });

    expect(await saveImage(canvasWith(jpeg), "2026-03-14", e)).toBe("cancelled");
  });

  it("reports failure when sharing fails for another reason", async () => {
    const e = env({ isTouch: () => true, share: async () => Promise.reject(new Error("denied")) });

    expect(await saveImage(canvasWith(jpeg), "2026-03-14", e)).toBe("failed");
  });

  it("reports failure when the canvas cannot be encoded", async () => {
    const e = env();

    expect(await saveImage(canvasWith(null), "2026-03-14", e)).toBe("failed");
    expect(e.download).not.toHaveBeenCalled();
  });
});
