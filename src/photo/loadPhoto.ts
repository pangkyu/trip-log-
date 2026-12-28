/** iPhone Safari의 캔버스 한도를 넘지 않도록 원본이 크면 긴 변을 이만큼으로 줄인다. */
const MAX_PHOTO_EDGE = 3000;

export const PHOTO_FAILED = "사진을 열지 못했습니다.";
export const HEIC_FAILED = "이 HEIC 사진을 열지 못했어요. JPG로 바꿔서 올려주세요.";

export function isHeic(file: { name: string; type: string }): boolean {
  return /hei[cf]$/i.test(file.name) || /hei[cf]/.test(file.type);
}

/** HEIC/HEIF 파일의 ftyp 상자에 들어 있는 대표 브랜드 */
const HEIC_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "mif1", "msf1", "heif"]);
/** 브랜드까지 읽는 데 필요한 앞부분 길이: 상자 크기 4 + "ftyp" 4 + 브랜드 4 */
const HEADER_BYTES = 12;

/** 파일 앞 12바이트로 HEIC인지 본다. 공유받은 파일은 이름이나 형식 정보가 틀릴 수 있다. */
export function hasHeicBrand(bytes: Uint8Array): boolean {
  if (bytes.length < HEADER_BYTES) return false;
  const text = new TextDecoder("latin1").decode(bytes.subarray(4, HEADER_BYTES));
  return text.startsWith("ftyp") && HEIC_BRANDS.has(text.slice(4));
}

async function looksLikeHeic(file: File): Promise<boolean> {
  if (isHeic(file)) return true;
  const bytes = new Uint8Array(await file.slice(0, HEADER_BYTES).arrayBuffer());
  return hasHeicBrand(bytes);
}

/** 그림을 캔버스로 옮긴다. 원본이 크면 줄인다. */
function toCanvas(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const s = Math.min(1, MAX_PHOTO_EDGE / Math.max(width, height));
  const c = document.createElement("canvas");
  c.width = width * s;
  c.height = height * s;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error(PHOTO_FAILED);
  ctx.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

/** 브라우저가 직접 여는 형식(JPG, PNG, WebP, Safari의 HEIC). EXIF 회전은 브라우저가 적용한다. */
async function decodeWithBrowser(file: File): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    return toCanvas(im, im.naturalWidth, im.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * 브라우저가 못 여는 HEIC는 heic-to(libheif)로 이 기기 안에서 푼다. 서버로 보내지 않는다.
 * 라이브러리가 3MB 남짓이라 HEIC를 처음 고를 때만 불러온다.
 */
async function decodeHeic(file: File): Promise<HTMLCanvasElement> {
  const { heicTo } = await import("heic-to/csp");
  const bitmap = await heicTo({ blob: file, type: "bitmap" });
  try {
    return toCanvas(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

/**
 * 사진 파일을 캔버스로 읽는다. 실패하면 안내 문구로 오류를 던진다.
 * HEIC를 따로 변환해야 할 때는 시간이 걸리므로 시작할 때 onConvert를 부른다.
 */
export async function loadPhoto(file: File, onConvert?: () => void): Promise<HTMLCanvasElement> {
  try {
    return await decodeWithBrowser(file);
  } catch {
    if (!(await looksLikeHeic(file))) throw new Error(PHOTO_FAILED);
  }
  onConvert?.();
  try {
    return await decodeHeic(file);
  } catch {
    throw new Error(HEIC_FAILED);
  }
}
