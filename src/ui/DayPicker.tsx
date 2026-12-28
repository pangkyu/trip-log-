import { totalMeters, usedMoves } from "../draw/draw";
import { km } from "../draw/format";
import type { Day, Mode } from "../parser/timeline-parser";

interface DayPickerProps {
  days: readonly Day[];
  cur: number;
  off: readonly Mode[];
  onGo: (index: number) => void;
  onDate: (date: string) => void;
}

/** 이전/다음 버튼, 달력, 그달의 날짜별 거리 막대 */
export function DayPicker({ days, cur, off, onGo, onDate }: DayPickerProps) {
  const day = days[cur];
  if (!day) return null;
  const month = day.date.slice(0, 7);
  // 여러 해의 기록이어도 그달 날짜만 거리를 계산한다.
  const inMonth = days
    .map((d, i) => ({ d, i }))
    .filter((o) => o.d.date.startsWith(month))
    .map((o) => ({ ...o, meters: totalMeters(usedMoves(o.d, off)) }));
  const max = Math.max(1, ...inMonth.map((o) => o.meters));
  return (
    <div>
      <label className="lab" htmlFor="date">
        날짜
      </label>
      <div className="day">
        <button
          type="button"
          id="prev"
          aria-label="기록이 있는 이전 날"
          disabled={cur === 0}
          onClick={() => onGo(cur - 1)}
        >
          ←
        </button>
        <input
          type="date"
          id="date"
          value={day.date}
          min={days[0].date}
          max={days[days.length - 1].date}
          onChange={(e) => onDate(e.target.value)}
        />
        <button
          type="button"
          id="next"
          aria-label="기록이 있는 다음 날"
          disabled={cur === days.length - 1}
          onClick={() => onGo(cur + 1)}
        >
          →
        </button>
      </div>
      <div id="bars">
        {inMonth.map((o) => {
          const text = `${o.d.date} ${km(o.meters)} km`;
          return (
            <button
              type="button"
              key={o.d.date}
              data-i={o.i}
              aria-pressed={o.i === cur}
              aria-label={text}
              title={text}
              onClick={() => onGo(o.i)}
            >
              <i style={{ height: `${(o.meters / max) * 100}%` }} />
            </button>
          );
        })}
      </div>
      <p className="cap" id="barcap">
        {Number(month.slice(5))}월 하루 이동 거리, 가장 긴 날 {km(max)} km
      </p>
    </div>
  );
}
