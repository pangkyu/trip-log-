/**
 * 기기별 타임라인 내보내기 안내 문구. 구글이 메뉴 이름을 바꿀 수 있으므로 안내 문구는 모두 이 파일에만 둔다.
 *
 * TODO(실기기 확인): 아래 메뉴 이름(verified: false)은 SPEC.md의 문구이며,
 * 실제 Android·iPhone 기기의 한국어 메뉴에서 아직 확인하지 않았다. 확인한 단계는 verified를 true로 바꾼다.
 */
export type Phone = "android" | "ios";

export interface GuideStep {
  /** 눌러야 할 메뉴 이름 */
  text: string;
  /** 버전에 따라 다른 이름 등 덧붙일 말 */
  note?: string;
  /** 실제 기기의 한국어 메뉴에서 이름을 확인했는지 */
  verified: boolean;
}

export interface PhoneGuide {
  tab: string;
  steps: readonly GuideStep[];
  tip?: string;
  /** 내보내면 만들어지는 파일 이름 */
  fileName: string;
}

const ANDROID: PhoneGuide = {
  tab: "Android",
  fileName: "Timeline.json",
  steps: [
    { text: "설정 앱", verified: false }, // TODO(실기기 확인)
    { text: "위치", verified: false }, // TODO(실기기 확인)
    { text: "위치 서비스", verified: false }, // TODO(실기기 확인)
    { text: "타임라인", verified: false }, // TODO(실기기 확인)
    { text: "타임라인 데이터 내보내기", verified: false }, // TODO(실기기 확인)
    { text: "계속", verified: false }, // TODO(실기기 확인)
    { text: "저장", verified: false }, // TODO(실기기 확인)
  ],
  tip: '메뉴가 안 보이면 설정에서 "타임라인"을 검색해 보세요.',
};

const IOS: PhoneGuide = {
  tab: "iPhone",
  fileName: "location-history.json",
  steps: [
    { text: "Google 지도 앱", verified: false }, // TODO(실기기 확인)
    { text: "프로필 사진", verified: false }, // TODO(실기기 확인)
    { text: "설정", verified: false }, // TODO(실기기 확인)
    { text: "위치 및 개인 정보 보호", note: '버전에 따라 "개인 콘텐츠"', verified: false }, // TODO(실기기 확인)
    { text: "타임라인 데이터 내보내기", verified: false }, // TODO(실기기 확인)
    { text: "파일에 저장", verified: false }, // TODO(실기기 확인)
  ],
};

export const GUIDE = {
  heading: "타임라인 파일 내보내기",
  intro: "구글 지도 타임라인은 폰 안에만 저장돼요. 폰에서 파일로 내보낸 뒤 '타임라인 JSON' 상자에 올려 주세요.",
  pcNotice:
    "타임라인 기록은 폰에만 있어서 폰에서 내보내야 해요. 폰에서 이 페이지를 열거나, 내보낸 파일을 이 컴퓨터로 옮겨서 올려 주세요.",
  tabsLabel: "기기 선택",
  upload: (fileName: string) => `저장한 ${fileName} 파일을 '타임라인 JSON' 상자에 올리기`,
  android: ANDROID,
  ios: IOS,
} as const;
