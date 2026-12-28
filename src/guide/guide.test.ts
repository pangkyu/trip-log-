import { describe, expect, it } from "vitest";
import { detectDevice } from "./detectDevice";
import { GUIDE } from "./guideCopy";

const UA = {
  android:
    "Mozilla/5.0 (Linux; Android 15; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
  iphone:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1",
  ipadDesktopMode:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15",
  macChrome:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
};

describe("detectDevice", () => {
  it("recognizes Android phones", () => {
    expect(detectDevice(UA.android, 5)).toBe("android");
  });

  it("recognizes iPhone, and iPad even when it reports itself as a Mac", () => {
    expect(detectDevice(UA.iphone, 5)).toBe("ios");
    expect(detectDevice(UA.ipadDesktopMode, 5)).toBe("ios");
  });

  it("treats desktop browsers as PC", () => {
    expect(detectDevice(UA.macChrome, 0)).toBe("pc");
    expect(detectDevice(UA.windows, 0)).toBe("pc");
    expect(detectDevice("", 0)).toBe("pc");
    // Mac Safari는 iPad 데스크톱 모드와 같은 UA지만 터치 지점이 없다.
    expect(detectDevice(UA.ipadDesktopMode, 0)).toBe("pc");
  });
});

describe("export guide copy", () => {
  it("lists the Android steps from the spec", () => {
    expect(GUIDE.android.steps.map((s) => s.text)).toEqual([
      "설정 앱",
      "위치",
      "위치 서비스",
      "타임라인",
      "타임라인 데이터 내보내기",
      "계속",
      "저장",
    ]);
    expect(GUIDE.android.tip).toContain('"타임라인"을 검색');
  });

  it("lists the iPhone steps from the spec, including the alternative menu name", () => {
    expect(GUIDE.ios.steps.map((s) => s.text)).toEqual([
      "Google 지도 앱",
      "프로필 사진",
      "설정",
      "위치 및 개인 정보 보호",
      "타임라인 데이터 내보내기",
      "파일에 저장",
    ]);
    expect(GUIDE.ios.steps[3].note).toContain("개인 콘텐츠");
  });

  it("keeps menu names marked as unverified until checked on a real device", () => {
    const menuSteps = [...GUIDE.android.steps, ...GUIDE.ios.steps];

    expect(menuSteps.every((s) => s.verified === false)).toBe(true);
  });

  it("names the exported file for each device", () => {
    expect(GUIDE.android.fileName).toBe("Timeline.json");
    expect(GUIDE.ios.fileName).toBe("location-history.json");
  });
});
