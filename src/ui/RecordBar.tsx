import { lastRecordText } from "./messages";

interface RecordBarProps {
  /** 저장된 기록 중 가장 늦은 날짜 */
  lastDate: string;
  onClear: () => void;
}

/** 언제 다시 내보내야 하는지 알 수 있게 마지막 기록 날짜를 보여주고, 저장된 기록을 지운다. */
export function RecordBar({ lastDate, onClear }: RecordBarProps) {
  return (
    <div className="records">
      <p id="lastRecord">{lastRecordText(lastDate)}</p>
      <button type="button" id="clear" onClick={onClear}>
        저장된 기록 모두 지우기
      </button>
    </div>
  );
}
