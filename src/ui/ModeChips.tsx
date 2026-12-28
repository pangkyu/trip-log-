import { km, MODE_LABEL } from "../draw/format";
import type { Day, Mode } from "../parser/timeline-parser";
import { MSG } from "./messages";

interface ModeChipsProps {
  day: Day | undefined;
  off: readonly Mode[];
  onToggle: (mode: Mode, on: boolean) => void;
}

/** 그날 쓴 이동 수단을 거리 순으로 보여주고 켜고 끈다. */
export function ModeChips({ day, off, onToggle }: ModeChipsProps) {
  const byMode = new Map<Mode, number>();
  for (const m of day?.moves ?? []) byMode.set(m.mode, (byMode.get(m.mode) ?? 0) + m.meters);
  const entries = [...byMode].sort((a, b) => b[1] - a[1]);
  return (
    <div className="chips" id="modes">
      {entries.length ? (
        entries.map(([mode, meters]) => (
          <label key={mode}>
            <input
              type="checkbox"
              id={`m-${mode}`}
              value={mode}
              checked={!off.includes(mode)}
              onChange={(e) => onToggle(mode, e.target.checked)}
            />
            {MODE_LABEL[mode]} {km(meters)} km
          </label>
        ))
      ) : (
        <span className="cap">{MSG.noMovesOnDay}</span>
      )}
    </div>
  );
}
