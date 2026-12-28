import { useEffect, useRef } from "react";
import { shareSignal, takeSharedFile } from "./sharedFile";

/**
 * 공유 시트로 열렸으면 받아 둔 파일을 onFile로 넘긴다(한 번만).
 * 주소의 "?shared=…"는 바로 지워, 새로고침해도 다시 읽지 않게 한다.
 */
export function useSharedFile(onFile: (file: File) => void, onFail: () => void): void {
  const handlers = useRef({ onFile, onFail });
  useEffect(() => {
    handlers.current = { onFile, onFail };
  });

  useEffect(() => {
    const signal = shareSignal(location.search);
    if (!signal) return;
    history.replaceState(null, "", location.pathname + location.hash);
    if (signal !== "file") {
      handlers.current.onFail();
      return;
    }
    takeSharedFile().then(
      (file) => (file ? handlers.current.onFile(file) : handlers.current.onFail()),
      () => handlers.current.onFail(),
    );
  }, []);
}
