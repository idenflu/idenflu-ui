import { dateOf } from "../shared/format";

export type Verdict = "pass" | "fail";
/** 새로 올린 파일은 File, 예제 사진은 Blob입니다. 실제 앱에서는 업로드한 뒤 받은 주소로 바꾸세요. */
export type Photo = { id: string; name: string; file: Blob };
/** 검사 항목 하나의 판정입니다. 적합으로 바꿔도 적어 둔 불량 내용은 검사를 완료할 때까지 남겨 둡니다. */
export type Result = { verdict: Verdict | null; reason: string; note: string; photos: Photo[] };
export type Results = Record<string, Result>;
export type ActionInput = { cause: string; content: string; owner: string; doneOn: string | null; photos: Photo[] };
/** 완료한 검사에서 나온 부적합입니다. 재검사에서 또 부적합이면 회차가 다른 항목으로 쌓입니다. */
export type Finding = { id: string; itemId: string; round: number; reason: string; note: string; photos: Photo[]; action: ActionInput | null };
export type CheckItem = { id: string; name: string; standard: string };
export type Status = "ready" | "inspecting" | "action" | "recheck" | "passed";
export type HistoryItem = { at: string; by: string; text: string };
export type Inspection = {
  id: string;
  product: string;
  lot: string;
  kind: string;
  inspector: string;
  plannedOn: string;
  status: Status;
  /** 1이면 첫 검사이고, 재검사할 때마다 1씩 늘어납니다. */
  round: number;
  items: CheckItem[];
  results: Results;
  findings: Finding[];
  history: HistoryItem[];
};
export type InspectionInput = { product: string; lot: string; kind: string; inspector: string; plannedOn: string | null };

const options = (values: string[]) => values.map((value) => ({ value, label: value }));
export const kinds = options(["입고 검사", "공정 검사", "출하 검사"]);
export const people = options(["김서연", "박도현", "윤지호", "정유진"]);
export const reasons = options(["긁힘·찍힘", "치수 벗어남", "조립 불량", "작동 이상", "표시·포장 오류", "기타"]);

const item = (id: string, name: string, standard: string): CheckItem => ({ id, name, standard });
/** 제품마다 정한 검사 기준입니다. */
export const standards: Record<string, CheckItem[]> = {
  "알루미늄 하우징": [
    item("surface", "표면", "긁힘, 찍힘과 얼룩이 없어야 합니다."),
    item("size", "외형 치수", "가로 120mm, 세로 80mm에서 ±0.2mm 이내여야 합니다."),
    item("thread", "나사산", "M4 게이지가 끝까지 걸림 없이 들어가야 합니다."),
    item("label", "식별 표시", "로트 번호가 작업 지시서와 같아야 합니다."),
  ],
  "제어 모듈": [
    item("solder", "납땜", "들뜬 단자와 이어 붙은 납이 없어야 합니다."),
    item("connector", "커넥터 체결", "잠금 고리가 끝까지 걸려야 합니다."),
    item("power", "전원 작동", "24V를 연결하면 3초 안에 녹색 표시등이 켜져야 합니다."),
    item("package", "포장", "정전기 방지 봉투를 밀봉하고 설명서를 넣어야 합니다."),
  ],
  "구동 모터": [
    item("shaft", "축 흔들림", "축 끝의 흔들림이 0.05mm 이하여야 합니다."),
    item("noise", "작동 소음", "1m 거리에서 55dB 이하여야 합니다."),
    item("cable", "배선", "피복이 벗겨지거나 눌린 곳이 없어야 합니다."),
  ],
};
export const products = options(Object.keys(standards));

export const createResult = (): Result => ({ verdict: null, reason: "", note: "", photos: [] });
export const createResults = (items: CheckItem[]): Results => Object.fromEntries(items.map(({ id }) => [id, createResult()]));

/** 파일 없이 미리보기를 확인하도록 만든 그림입니다. */
const picture = (id: string, name: string, mark: string): Photo => ({
  id, name, file: new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640">
<rect width="960" height="640" fill="#39424e"/><rect x="150" y="110" width="660" height="420" rx="26" fill="#b9c1ca"/>
<rect x="186" y="146" width="588" height="348" rx="12" fill="#d3d9df"/>
<g fill="#737e8a"><circle cx="222" cy="182" r="14"/><circle cx="738" cy="182" r="14"/><circle cx="222" cy="458" r="14"/><circle cx="738" cy="458" r="14"/></g>
${mark}</svg>`], { type: "image/svg+xml" }),
});
const scratch = `<path d="M390 300l150 62M420 286l92 40" stroke="#4a535d" stroke-width="6" stroke-linecap="round"/><circle cx="465" cy="326" r="108" fill="none" stroke="#d92d20" stroke-width="8"/>`;
const connector = `<rect x="380" y="260" width="210" height="110" fill="#2b323b"/><path d="M400 260v-34h60v34M510 260v-56h60v56" fill="#eef1f4"/><circle cx="540" cy="222" r="70" fill="none" stroke="#d92d20" stroke-width="8"/>`;

/** 언제 열어도 할 일이 있도록 오늘을 기준으로 만듭니다. */
export function createInspections(): Inspection[] {
  const day = (offset: number) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return dateOf(date);
  };
  const make = (id: string, product: string, lot: string, kind: string, inspector: string, offset: number, rest: Partial<Inspection> = {}): Inspection => ({
    id, product, lot, kind, inspector, plannedOn: day(offset), status: "ready", round: 1,
    items: standards[product], results: createResults(standards[product]), findings: [], history: [], ...rest,
  });
  const housing: Finding = {
    id: "F-1", itemId: "surface", round: 1, reason: "긁힘·찍힘", note: "윗면 가운데에 길이 12mm 긁힘이 있습니다.",
    photos: [picture("P-1", "윗면-긁힘.svg", scratch)], action: null,
  };
  const wiring: Finding = {
    id: "F-2", itemId: "connector", round: 1, reason: "조립 불량", note: "오른쪽 잠금 고리가 걸리지 않았습니다.",
    photos: [picture("P-2", "커넥터-들뜸.svg", connector)],
    action: { cause: "체결 확인 단계가 작업 순서에서 빠졌습니다.", content: "커넥터를 다시 체결하고 작업 순서에 확인 단계를 넣었습니다.", owner: "윤지호", doneOn: day(-1), photos: [] },
  };
  return [
    make("QC-1042", "제어 모듈", "CM-2612-07", "출하 검사", "김서연", 0),
    make("QC-1041", "알루미늄 하우징", "AH-2612-15", "입고 검사", "박도현", -1, {
      status: "action", findings: [housing], history: [{ at: `${day(-1)} 14:20`, by: "박도현", text: "1차 검사 완료 · 부적합 1건" }],
    }),
    make("QC-1040", "제어 모듈", "CM-2612-06", "공정 검사", "김서연", -2, {
      status: "recheck", round: 2, findings: [wiring],
      history: [
        { at: `${day(-2)} 10:05`, by: "김서연", text: "1차 검사 완료 · 부적합 1건" },
        { at: `${day(-1)} 16:40`, by: "윤지호", text: "시정 조치 1건 기록" },
        { at: `${day(-1)} 16:45`, by: "윤지호", text: "재검사 요청" },
      ],
    }),
    make("QC-1043", "구동 모터", "DM-2612-03", "출하 검사", "정유진", 1),
    make("QC-1039", "구동 모터", "DM-2612-02", "공정 검사", "정유진", -3, {
      status: "passed", history: [{ at: `${day(-3)} 11:30`, by: "정유진", text: "1차 검사 완료 · 모두 적합" }],
    }),
  ];
}
