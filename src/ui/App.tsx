import { useEffect, useRef, useState } from "react";
import { RATIOS } from "../draw/canvasSize";
import { browserDevice } from "../guide/detectDevice";
import { ExportGuide } from "../guide/ExportGuide";
import { LAYOUT_LABEL, type Layout } from "../draw/draw";
import { readTimeline } from "../parser/readTimeline";
import { parseTimeline, type Day, type Mode } from "../parser/timeline-parser";
import { loadPhoto, PHOTO_FAILED } from "../photo/loadPhoto";
import { samplePhoto } from "../sample/samplePhoto";
import { sampleTimeline } from "../sample/sampleTimeline";
import { saveImage } from "../save/saveImage";
import { useSharedFile } from "../share/useSharedFile";
import { DayPicker } from "./DayPicker";
import { FileBox } from "./FileBox";
import { indexedDbDayStore } from "../store/dayStore";
import { dayStatus, MSG, noRecordOn, recordCount, storedCount } from "./messages";
import { ModeChips } from "./ModeChips";
import { info, Notice, warn, type Status } from "./Notice";
import { PhotoControls } from "./PhotoControls";
import { RecordBar } from "./RecordBar";
import { Segmented } from "./Segmented";
import { StampCanvas, type StampOptions } from "./StampCanvas";
import { useFontsLoaded } from "./useFontsLoaded";
import { useSavedRecords } from "./useSavedRecords";

const INITIAL_OPTIONS: StampOptions = {
  layout: "bar",
  ratio: "4:5",
  off: [],
  title: "",
  zoom: 1,
  px: 0.5,
  py: 0.5,
  shade: 0.65,
  hide: true,
};
const PHOTO_RESET = { zoom: 1, px: 0.5, py: 0.5 } as const;
const TITLE_MAX = 24;
const LAYOUT_OPTIONS = Object.entries(LAYOUT_LABEL) as [Layout, string][];
const RATIO_OPTIONS = RATIOS.map((r) => [r, r] as const);

const withMoves = (days: readonly Day[]) => days.filter((d) => d.moves.length);
const sampleDays = () => withMoves(parseTimeline(sampleTimeline()).days);
const messageOf = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

export function App() {
  const [days, setDays] = useState<Day[]>(sampleDays);
  const [cur, setCur] = useState(() => days.length - 1);
  const [photo, setPhoto] = useState<HTMLCanvasElement>(samplePhoto);
  const [sample, setSample] = useState(true);
  const [options, setOptions] = useState<StampOptions>(INITIAL_OPTIONS);
  const [status, setStatus] = useState<Status>(() => info(MSG.intro));
  const [jsonHint, setJsonHint] = useState<string>(MSG.jsonHint);
  const [photoHint, setPhotoHint] = useState<string>(MSG.photoHint);
  const [device] = useState(browserDevice);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const fontTick = useFontsLoaded();
  const day = days[cur];
  // 파일을 읽는 동안 바뀐 설정을 await 뒤에서도 보도록 최신 값을 들고 있는다.
  const latest = useRef({ options, sample });
  useEffect(() => {
    latest.current = { options, sample };
  });
  // 빨리 연달아 올렸을 때 먼저 올린 파일이 나중에 끝나 덮어쓰지 않게 한다.
  const jsonRequest = useRef(0);
  const photoRequest = useRef(0);

  const update = (patch: Partial<StampOptions>) => setOptions((o) => ({ ...o, ...patch }));
  /** 날짜·수단·숨기기가 바뀌면 상태 줄을 그날 기록으로 바꾼다(예시일 때는 그대로). */
  const announce = (d: Day | undefined, o: StampOptions, isSample = sample) => {
    if (isSample || !d) return;
    const text = dayStatus(d, o);
    setStatus(text === MSG.noRoute ? warn(text) : info(text));
  };
  const go = (i: number) => {
    const next = Math.max(0, Math.min(days.length - 1, i));
    setCur(next);
    announce(days[next], options);
  };
  const pickDate = (date: string) => {
    if (!date) return;
    const i = days.findIndex((d) => d.date === date);
    if (i >= 0) go(i);
    else setStatus(warn(noRecordOn(date)));
  };
  const toggleMode = (mode: Mode, on: boolean) => {
    const off = on ? options.off.filter((x) => x !== mode) : [...options.off, mode];
    const next = { ...options, off };
    setOptions(next);
    announce(day, next);
  };
  const setHide = (hide: boolean) => {
    const next = { ...options, hide };
    setOptions(next);
    announce(day, next);
  };
  const showRecords = (list: Day[], index: number, hint: string) => {
    setDays(list);
    setSample(false);
    latest.current = { ...latest.current, sample: false };
    setJsonHint(hint);
    setCur(index);
    announce(list[index], latest.current.options, false);
  };
  // 저장된 기록을 읽기 전에 파일을 올렸다면 훅이 복원을 건너뛰고, 합친 결과가 화면에 나온다.
  const records = useSavedRecords(indexedDbDayStore, (saved) =>
    showRecords(saved, saved.length - 1, storedCount(saved.length)),
  );

  const onJson = async (file: File) => {
    const request = ++jsonRequest.current;
    setStatus(info(MSG.reading));
    try {
      const timeline = await readTimeline(file);
      if (request !== jsonRequest.current) return;
      const loaded = withMoves(timeline.days);
      if (!loaded.length) throw new Error(MSG.noMoves);
      const merged = await records.merge(loaded);
      if (request !== jsonRequest.current) return;
      const newest = loaded[loaded.length - 1].date;
      const index = Math.max(0, merged.findIndex((d) => d.date === newest));
      showRecords(merged, index, recordCount(timeline.source, loaded.length));
    } catch (error: unknown) {
      if (request === jsonRequest.current) setStatus(warn(messageOf(error, MSG.noMoves)));
    }
  };
  // Android 공유 시트로 받은 파일은 파일 상자로 올린 것과 똑같이 처리한다.
  useSharedFile(onJson, () => setStatus(warn(MSG.shareFailed)));
  const onPhoto = async (file: File) => {
    const request = ++photoRequest.current;
    try {
      const canvas = await loadPhoto(file, () => {
        if (request === photoRequest.current) setStatus(info(MSG.convertingHeic));
      });
      if (request !== photoRequest.current) return;
      setPhoto(canvas);
      setPhotoHint(file.name);
      update(PHOTO_RESET);
      if (latest.current.sample) setStatus(info(MSG.photoSwapped));
    } catch (error: unknown) {
      if (request === photoRequest.current) setStatus(warn(messageOf(error, PHOTO_FAILED)));
    }
  };
  const onClear = async () => {
    jsonRequest.current++; // 읽는 중인 파일이 있으면 지운 뒤에 다시 나타나지 않게 한다.
    const cleared = await records.clear();
    const list = sampleDays();
    setDays(list);
    setCur(list.length - 1);
    setSample(true);
    latest.current = { ...latest.current, sample: true };
    setJsonHint(MSG.jsonHint);
    setStatus(cleared ? info(MSG.cleared) : warn(MSG.clearFailed));
  };
  const onSave = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !day) return;
    const outcome = await saveImage(canvas, day.date);
    if (outcome === "downloaded") setStatus(info(MSG.saved));
    if (outcome === "failed") setStatus(warn(MSG.saveFailed));
  };

  return (
    <main>
      <header>
        <h1>하루 이동 스탬프</h1>
        <p>
          타임라인 JSON과 사진을 올리면 그날 이동한 거리와 경로를 사진에 얹어 드려요. 파일은 서버로
          보내지 않고 이 브라우저 안에서만 처리합니다.
        </p>
      </header>

      {/* 저장된 기록이 없을 때만. 읽는 중에는 숨겨, 다시 온 사용자에게 안내가 비쳤다 사라지지 않게 한다. */}
      {records.loaded && !records.stored && sample && <ExportGuide device={device} />}

      <div className="work">
        {/* 처음 할 일은 파일 올리기라서, 폰에서도 미리보기보다 먼저 보이게 둔다. */}
        <section id="inputs" aria-label="파일">
          <div className="files">
            <FileBox
              inputId="json"
              hintId="jname"
              title="타임라인 JSON"
              hint={jsonHint}
              accept=".json,application/json"
              onFile={onJson}
            />
            <FileBox
              inputId="photo"
              hintId="pname"
              title="사진"
              hint={photoHint}
              accept="image/*"
              onFile={onPhoto}
            />
          </div>
          {records.stored && !sample && (
            <RecordBar lastDate={days[days.length - 1].date} onClear={onClear} />
          )}
        </section>

        <section id="stage" aria-label="미리보기" ref={stageRef} tabIndex={-1}>
          <StampCanvas
            canvasRef={canvasRef}
            photo={photo}
            day={day}
            options={options}
            redraw={fontTick}
            onMove={(px, py) => update({ px, py })}
          />
          <Notice
            status={status}
            onClose={() => {
              setStatus(info(""));
              // 닫기 버튼이 사라져도 키보드 포커스가 페이지 처음으로 튀지 않게 한다.
              stageRef.current?.focus();
            }}
          />
        </section>

        <section id="panel" aria-label="편집">
          <DayPicker days={days} cur={cur} off={options.off} onGo={go} onDate={pickDate} />
          <fieldset>
            <legend>거리에 넣을 이동 수단</legend>
            <ModeChips day={day} off={options.off} onToggle={toggleMode} />
          </fieldset>
          <fieldset>
            <legend>배치</legend>
            <Segmented
              name="layout"
              options={LAYOUT_OPTIONS}
              value={options.layout}
              onChange={(layout) => update({ layout })}
            />
          </fieldset>
          <fieldset>
            <legend>비율</legend>
            <Segmented
              name="ratio"
              options={RATIO_OPTIONS}
              value={options.ratio}
              onChange={(ratio) => update({ ratio })}
            />
          </fieldset>
          <div>
            <label className="lab" htmlFor="title">
              문구 (선택)
            </label>
            <input
              id="title"
              maxLength={TITLE_MAX}
              placeholder="예: 비 오는 날의 산책"
              value={options.title}
              onChange={(e) => update({ title: e.target.value })}
            />
          </div>
          <PhotoControls values={options} onChange={update} />
          <label className="chk">
            <input
              type="checkbox"
              id="hide"
              checked={options.hide}
              onChange={(e) => setHide(e.target.checked)}
            />
            <span>출발지·도착지 주변 300m 경로 숨기기</span>
          </label>
          <button type="button" id="save" onClick={onSave}>
            이미지 저장
          </button>
        </section>
      </div>

      <footer>
        HEIC 사진은 <a href="licenses/heic-to.txt" target="_blank" rel="noopener">
          heic-to (LGPL-3.0, 새 탭)
        </a>
        로 이 기기 안에서 엽니다.
      </footer>
    </main>
  );
}
