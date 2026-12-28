import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { App } from "./ui/App";

const root = document.getElementById("root");
if (!root) throw new Error("#root 요소가 없습니다.");
// 서비스 워커는 Android 공유로 받기에만 쓴다(public/sw.js). 개발 서버에서는 등록하지 않는다.
// 등록에 실패해도 파일 선택으로 올릴 수 있으므로 앱은 그대로 동작한다.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js").catch(() => {});
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
