const JPEG_QUALITY = 0.93;
const REVOKE_DELAY_MS = 5000;

export type SaveOutcome = "downloaded" | "shared" | "cancelled" | "failed";

/** 브라우저 기능을 바꿔 끼울 수 있게 모아 둔다(테스트용). */
export interface SaveEnv {
  isTouch: () => boolean;
  canShare: (data: ShareData) => boolean;
  share: (data: ShareData) => Promise<void>;
  download: (blob: Blob, name: string) => void;
}

export const browserSaveEnv: SaveEnv = {
  isTouch: () => matchMedia("(pointer:coarse)").matches,
  canShare: (data) => navigator.canShare?.(data) ?? false,
  share: (data) => navigator.share(data),
  download: (blob, name) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), REVOKE_DELAY_MS);
  },
};

export function fileName(date: string): string {
  return "이동기록_" + date + ".jpg";
}

function toJpeg(canvas: Pick<HTMLCanvasElement, "toBlob">): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
}

/** 폰에서는 공유 시트(사진첩 저장·SNS)로, 그 밖에는 JPG 다운로드로 저장한다. */
export async function saveImage(
  canvas: Pick<HTMLCanvasElement, "toBlob">,
  date: string,
  env: SaveEnv = browserSaveEnv,
): Promise<SaveOutcome> {
  try {
    const blob = await toJpeg(canvas);
    if (!blob) return "failed";
    const name = fileName(date);
    const file = new File([blob], name, { type: "image/jpeg" });
    if (env.isTouch() && env.canShare({ files: [file] })) {
      await env.share({ files: [file] });
      return "shared";
    }
    env.download(blob, name);
    return "downloaded";
  } catch (error: unknown) {
    return error instanceof Error && error.name === "AbortError" ? "cancelled" : "failed";
  }
}
