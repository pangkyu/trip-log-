export type Device = "android" | "ios" | "pc";

/** iPad는 데스크톱 모드에서 Mac이라고 밝히므로 터치 지점 수로 가린다. */
const IPAD_MIN_TOUCH_POINTS = 2;

/** 접속 기기에 맞는 안내 탭을 먼저 열기 위한 대략적인 판별. 틀려도 탭을 바꿀 수 있다. */
export function detectDevice(userAgent: string, maxTouchPoints: number): Device {
  if (/android/i.test(userAgent)) return "android";
  if (/iphone|ipad|ipod/i.test(userAgent)) return "ios";
  if (/macintosh/i.test(userAgent) && maxTouchPoints >= IPAD_MIN_TOUCH_POINTS) return "ios";
  return "pc";
}

export function browserDevice(): Device {
  return detectDevice(navigator.userAgent, navigator.maxTouchPoints ?? 0);
}
