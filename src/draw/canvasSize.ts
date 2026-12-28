export type Ratio = "4:5" | "1:1" | "9:16" | "원본";

export const RATIOS: readonly Ratio[] = ["4:5", "1:1", "9:16", "원본"];

const FIXED_SIZE: Record<Ratio, readonly [number, number] | null> = {
  "4:5": [1080, 1350],
  "1:1": [1080, 1080],
  "9:16": [1080, 1920],
  원본: null,
};

/** 원본 비율일 때 긴 변의 최대 길이와 최대 확대 배율 */
const ORIGINAL_MAX_EDGE = 2160;
const ORIGINAL_MAX_SCALE = 2;

export function canvasSize(
  ratio: Ratio,
  photo: { width: number; height: number },
): [width: number, height: number] {
  const fixed = FIXED_SIZE[ratio];
  if (fixed) return [fixed[0], fixed[1]];
  const scale = Math.min(
    ORIGINAL_MAX_EDGE / Math.max(photo.width, photo.height),
    ORIGINAL_MAX_SCALE,
  );
  return [Math.round(photo.width * scale), Math.round(photo.height * scale)];
}
