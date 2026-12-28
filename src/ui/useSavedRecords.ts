import { useEffect, useRef, useState } from "react";
import type { Day } from "../parser/timeline-parser";
import type { DayStore } from "../store/dayStore";
import { createSavedDays } from "../store/savedDays";

export interface SavedRecords {
  /** 지금 화면의 기록이 저장소에 들어 있는지 */
  stored: boolean;
  /** 처음 저장소 읽기가 끝났는지(실패해도 true) */
  loaded: boolean;
  /** 새 파일의 기록을 저장된 기록과 합쳐 저장하고, 합친 결과를 돌려준다. */
  merge: (incoming: readonly Day[]) => Promise<Day[]>;
  /** 저장된 기록을 지운다. 지우지 못했으면 false. */
  clear: () => Promise<boolean>;
}

/** 저장소의 기록을 처음에 한 번 읽어 onRestore로 넘기고, 합치기·지우기를 맡는다. */
export function useSavedRecords(store: DayStore, onRestore: (days: Day[]) => void): SavedRecords {
  const [stored, setStored] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saved] = useState(() => createSavedDays(store));
  // 마지막으로 바뀐 기록에 대한 쓰기 결과만 반영한다.
  const change = useRef(0);
  const restore = useRef(onRestore);
  useEffect(() => {
    restore.current = onRestore;
  });

  useEffect(() => {
    let alive = true;
    void saved.load().then((days) => {
      if (!alive) return;
      setLoaded(true);
      if (!days.length || change.current) return;
      setStored(true);
      restore.current(days);
    });
    return () => {
      alive = false;
    };
  }, [saved]);

  const merge = async (incoming: readonly Day[]) => {
    const { days, written } = await saved.merge(incoming);
    const mine = ++change.current;
    void written.then((ok) => {
      if (mine === change.current) setStored(ok);
    });
    return days;
  };

  const clear = async () => {
    ++change.current;
    setStored(false);
    return saved.clear();
  };

  return { stored, loaded, merge, clear };
}
