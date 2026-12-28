import { useEffect, useState } from "react";

const FONT_FACES = [
  '700 40px "Barlow Condensed"',
  '600 40px "Barlow Condensed"',
  '400 40px "IBM Plex Sans KR"',
  '600 40px "IBM Plex Sans KR"',
  '700 40px "IBM Plex Sans KR"',
];
/** 캔버스에 자주 쓰는 글자. 한글 서체는 글자 범위별로 나눠 받으므로 미리 불러 둔다. */
const PRELOAD_TEXT = "하루이동시간들른장소가장긴곳분0123456789월요일km";

/** 웹폰트가 도착할 때마다 바뀌는 값. 캔버스를 다시 그리는 신호로 쓴다. */
export function useFontsLoaded(): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    const bump = () => {
      if (alive) setTick((t) => t + 1);
    };
    // 서체를 못 받아도 대체 서체로 그리면 되므로 실패는 무시한다.
    Promise.all(FONT_FACES.map((f) => document.fonts.load(f, PRELOAD_TEXT))).then(bump, () => {});
    document.fonts.addEventListener("loadingdone", bump);
    return () => {
      alive = false;
      document.fonts.removeEventListener("loadingdone", bump);
    };
  }, []);
  return tick;
}
