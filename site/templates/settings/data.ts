import type { SelectOption } from "@idenflu/idf-ui-react";

/** 서버에 적용하는 설정값입니다. 숫자는 입력 중에 비울 수 있어 null을 허용하고, 적용하기 전에 확인합니다. */
export type SettingValues = {
  serviceName: string;
  loginNotice: string;
  timeZone: string;
  sessionMinutes: number | null;
  loginAttempts: number | null;
  twoFactor: boolean;
  emailAlerts: boolean;
  senderEmail: string;
  digest: string;
  uploadLimit: number | null;
  logDays: number | null;
};
export type SettingKey = keyof SettingValues;
export type GroupId = "general" | "security" | "alerts" | "files";

type Common = {
  key: SettingKey;
  label: string;
  hint?: string;
  /** 바뀐 값이 사용자에게 언제 적용되는지 적습니다. */
  when: string;
};
export type Setting = Common & (
  | { kind: "text"; type?: "email"; required?: boolean }
  | { kind: "number"; min: number; max: number; unit: string }
  | { kind: "select"; options: SelectOption[] }
  | { kind: "switch" }
);
export type SettingGroup = { id: GroupId; title: string; description: string; settings: Setting[] };

export const settingGroups: SettingGroup[] = [
  { id: "general", title: "기본 정보", description: "로그인 화면과 메일에 표시합니다.", settings: [
    { key: "serviceName", label: "서비스 이름", kind: "text", required: true, when: "즉시" },
    { key: "timeZone", label: "기준 시간대", kind: "select", when: "즉시", options: [
      { value: "Asia/Seoul", label: "서울 (UTC+9)" }, { value: "Asia/Ho_Chi_Minh", label: "호찌민 (UTC+7)" }, { value: "UTC", label: "협정 세계시 (UTC)" },
    ] },
    { key: "loginNotice", label: "로그인 안내", kind: "text", hint: "비우면 안내를 표시하지 않습니다.", when: "즉시" },
  ] },
  { id: "security", title: "로그인과 보안", description: "모든 사용자에게 같은 기준을 적용합니다.", settings: [
    { key: "sessionMinutes", label: "자동 로그아웃", kind: "number", min: 5, max: 480, unit: "분", hint: "이 시간 동안 사용하지 않으면 로그아웃합니다.", when: "다음 로그인" },
    { key: "loginAttempts", label: "비밀번호 오류 허용", kind: "number", min: 3, max: 10, unit: "회", hint: "넘으면 계정을 10분 동안 잠급니다.", when: "즉시" },
    { key: "twoFactor", label: "2단계 인증 필수", kind: "switch", hint: "등록하지 않은 사용자는 로그인할 때 먼저 등록해야 합니다.", when: "다음 로그인" },
  ] },
  { id: "alerts", title: "알림 메일", description: "승인 요청과 처리 결과를 메일로 보냅니다.", settings: [
    { key: "emailAlerts", label: "알림 메일 보내기", kind: "switch", when: "즉시" },
    { key: "senderEmail", label: "보내는 주소", kind: "text", type: "email", when: "다음 발송" },
    { key: "digest", label: "보내는 주기", kind: "select", when: "다음 발송", options: [
      { value: "instant", label: "발생할 때마다" }, { value: "daily", label: "매일 오전 9시에 모아서" }, { value: "weekly", label: "매주 월요일에 모아서" },
    ] },
  ] },
  { id: "files", title: "파일과 기록", description: "저장 공간과 보관 기간을 정합니다.", settings: [
    { key: "uploadLimit", label: "파일 하나의 최대 크기", kind: "number", min: 1, max: 500, unit: "MB", when: "즉시" },
    { key: "logDays", label: "접속 기록 보관", kind: "number", min: 90, max: 1825, unit: "일", hint: "기간을 줄이면 지난 기록은 되돌릴 수 없게 삭제됩니다.", when: "매일 자정" },
  ] },
];

/** 제품이 처음 제공하는 값입니다. 지금 적용된 값이나 편집 중인 값과 다릅니다. */
export const defaultSettings: SettingValues = {
  serviceName: "업무 포털",
  loginNotice: "",
  timeZone: "Asia/Seoul",
  sessionMinutes: 30,
  loginAttempts: 5,
  twoFactor: false,
  emailAlerts: true,
  senderEmail: "no-reply@example.com",
  digest: "instant",
  uploadLimit: 50,
  logDays: 365,
};

export type HistoryItem = { key: SettingKey; from: string; to: string };
/** 한 번 적용한 기록입니다. 나중에 선택지의 이름이 바뀌어도 당시 내용을 알 수 있게 표시한 글을 남깁니다. */
export type HistoryEntry = { id: string; at: string; by: string; reason: string; items: HistoryItem[] };
export type SettingsStore = { applied: SettingValues; history: HistoryEntry[] };

/** 서버가 로그인 정보로 확인하는 사람입니다. */
export const operator = "김민수";

export const sampleStore: SettingsStore = {
  applied: {
    ...defaultSettings, serviceName: "예시상사 업무 포털", loginNotice: "비밀번호를 다른 사람과 공유하지 마세요.",
    sessionMinutes: 60, twoFactor: true, digest: "daily", uploadLimit: 100,
  },
  history: [
    { id: "SET-02", at: "2026-12-14 10:20", by: "이서연", reason: "연말 보안 점검 결과 반영", items: [
      { key: "twoFactor", from: "사용 안 함", to: "사용" },
      { key: "loginNotice", from: "없음", to: "비밀번호를 다른 사람과 공유하지 마세요." },
    ] },
    { id: "SET-01", at: "2026-11-02 14:05", by: "김민수", reason: "서비스를 열기 전 초기 설정", items: [
      { key: "serviceName", from: "업무 포털", to: "예시상사 업무 포털" },
      { key: "sessionMinutes", from: "30분", to: "60분" },
      { key: "digest", from: "발생할 때마다", to: "매일 오전 9시에 모아서" },
      { key: "uploadLimit", from: "50MB", to: "100MB" },
    ] },
  ],
};
