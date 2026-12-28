import { useRef, useState, type KeyboardEvent } from "react";
import type { Device } from "./detectDevice";
import { GUIDE, type Phone } from "./guideCopy";

const PHONES: readonly Phone[] = ["android", "ios"];

interface ExportGuideProps {
  device: Device;
}

/** 저장된 기록이 없을 때 첫 화면에 보여주는 기기별 내보내기 안내. 접속 기기의 탭을 먼저 연다. */
export function ExportGuide({ device }: ExportGuideProps) {
  const [tab, setTab] = useState<Phone>(device === "ios" ? "ios" : "android");
  const tabRefs = useRef(new Map<Phone, HTMLButtonElement>());

  // 탭 목록에서는 좌우 화살표로 탭을 옮긴다(WAI-ARIA 탭 패턴).
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = PHONES[(PHONES.indexOf(tab) + 1) % PHONES.length];
    setTab(next);
    tabRefs.current.get(next)?.focus();
  };

  return (
    <section id="guide" aria-labelledby="guide-title">
      <h2 id="guide-title">{GUIDE.heading}</h2>
      {device === "pc" && <p id="pcNotice">{GUIDE.pcNotice}</p>}
      <p>{GUIDE.intro}</p>
      <div className="tabs" role="tablist" aria-label={GUIDE.tabsLabel} onKeyDown={onKeyDown}>
        {PHONES.map((phone) => (
          <button
            key={phone}
            type="button"
            role="tab"
            id={`tab-${phone}`}
            aria-selected={tab === phone}
            aria-controls={`steps-${phone}`}
            tabIndex={tab === phone ? 0 : -1}
            ref={(el) => {
              if (el) tabRefs.current.set(phone, el);
              else tabRefs.current.delete(phone);
            }}
            onClick={() => setTab(phone)}
          >
            {GUIDE[phone].tab}
          </button>
        ))}
      </div>
      {PHONES.map((phone) => {
        const guide = GUIDE[phone];
        return (
          <div
            key={phone}
            role="tabpanel"
            id={`steps-${phone}`}
            aria-labelledby={`tab-${phone}`}
            // 패널에 글만 있으므로 Tab 키로 탭 다음에 단계 목록으로 올 수 있게 한다.
            tabIndex={0}
            hidden={tab !== phone}
          >
            {/* 목록 모양을 CSS로 지워도 Safari 화면 낭독기가 목록으로 읽도록 role을 둔다. */}
            <ol role="list">
              {guide.steps.map((step) => (
                <li key={step.text}>
                  <b>{step.text}</b>
                  {step.note && <span className="note"> ({step.note})</span>}
                </li>
              ))}
              <li>{GUIDE.upload(guide.fileName)}</li>
            </ol>
            {guide.tip && <p className="cap">{guide.tip}</p>}
          </div>
        );
      })}
    </section>
  );
}
