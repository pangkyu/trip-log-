/** iPhone Safari의 캔버스 한도를 넘지 않도록 원본이 크면 긴 변을 이만큼으로 줄인다. */
const MAX_PHOTO_EDGE = 3000;

export const PHOTO_FAILED = "사진을 열지 못했습니다.";
export const HEIC_UNSUPPORTED =
  "이 브라우저는 HEIC 사진을 열지 못해요. JPG로 바꿔서 올려주세요.";

export function isHeic(file: { name: string; type: string }): boolean {
  return /hei[cf]$/i.test(file.name) || /hei[cf]/.test(file.type);
}

/** 사진 파일을 캔버스로 읽는다. EXIF 회전은 브라우저가 적용한다. 실패하면 안내 문구로 오류를 던진다. */
export async function loadPhoto(file: File): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    const s = Math.min(1, MAX_PHOTO_EDGE / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement("canvas");
    c.width = im.naturalWidth * s;
    c.height = im.naturalHeight * s;
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error(PHOTO_FAILED);
    ctx.drawImage(im, 0, 0, c.width, c.height);
    return c;
  } catch {
    throw new Error(isHeic(file) ? HEIC_UNSUPPORTED : PHOTO_FAILED);
  } finally {
    URL.revokeObjectURL(url);
  }
}
