/**
 * 마우스로 사진을 끌 때의 새 위치(0~1).
 * overflow는 사진이 캔버스보다 넘치는 픽셀 수, cssToCanvas는 화면 1px이 캔버스 몇 px인지.
 * 넘치는 부분이 없으면 위치를 바꾸지 않는다.
 */
export function dragPosition(
  deltaCss: number,
  overflow: number,
  origin: number,
  cssToCanvas: number,
): number {
  if (overflow <= 1) return origin;
  return Math.max(0, Math.min(1, origin - (deltaCss * cssToCanvas) / overflow));
}
