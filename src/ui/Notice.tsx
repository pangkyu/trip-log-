/** info: 미리보기 아래 설명 줄, warn: 화면 아래에 떠서 어디를 보고 있어도 보이는 알림 */
export type Tone = "info" | "warn";

export interface Status {
  text: string;
  tone: Tone;
}

export const info = (text: string): Status => ({ text, tone: "info" });
export const warn = (text: string): Status => ({ text, tone: "warn" });

interface NoticeProps {
  status: Status;
  onClose: () => void;
}

/** 상태 문구 한 줄. 경고는 닫을 수 있다. */
export function Notice({ status, onClose }: NoticeProps) {
  return (
    <div className="notice" data-tone={status.tone}>
      <p id="status" role="status">
        {status.text}
      </p>
      {status.tone === "warn" && (
        <button type="button" className="close" aria-label="알림 닫기" onClick={onClose}>
          ×
        </button>
      )}
    </div>
  );
}
