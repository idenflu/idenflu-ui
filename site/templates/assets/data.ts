import { dateOf } from "../shared/format";

export type AssetStatus = "available" | "lent" | "disposed";
/** 실사에서 장부와 다른 점입니다. */
export type Difference = "missing" | "location" | "holder" | "damaged";
export type HistoryKind = "registered" | "lent" | "returned" | "mismatch" | "settled" | "disposed";
export type HistoryEntry = { id: string; at: string; by: string; kind: HistoryKind; text: string; note?: string };
export type Asset = {
  /** 자산에 붙인 번호입니다. 등록할 때 서버가 정하며 폐기해도 다시 쓰지 않습니다. */
  id: string;
  name: string;
  category: string;
  serial: string;
  acquiredOn: string;
  /** 대여하지 않을 때 보관하는 곳입니다. */
  location: string;
  status: AssetStatus;
  /** 대여 중일 때만 있습니다. */
  holder: string | null;
  dueOn: string | null;
  /** 실사에서 장부와 달랐고 아직 정리하지 않은 내용입니다. */
  issue: { found: Difference; note: string; on: string } | null;
  /** 저장할 때마다 늘어납니다. 다른 담당자의 변경을 덮어쓰지 않게 합니다. */
  version: number;
  /** 최근 기록이 앞에 옵니다. */
  history: HistoryEntry[];
};
export type Check = { result: "match" | "mismatch"; found: Difference | ""; note: string; /** 확인할 때의 장부 내용입니다. */ ledger: string; at: string; by: string };
export type Stocktake = { id: string; name: string; targets: string[]; checks: Record<string, Check>; closedOn: string | null };

export type AssetInput = { name: string; category: string; serial: string; location: string; acquiredOn: string | null };
export type LendInput = { holder: string; dueOn: string | null; note: string };
export type ReturnInput = { location: string; condition: "good" | "damaged"; note: string };
export type CheckInput = { found: Difference | ""; note: string };
export type SettleInput = { location: string; note: string };
export type DisposeInput = { reason: string; note: string };

/** 화면을 보고 있는 자산 담당자입니다. 실제 앱에서는 로그인한 사람입니다. */
export const me = "김서연";
export const colleague = "박민재";

const options = (values: string[]) => values.map((value) => ({ value, label: value }));
export const prefixes: Record<string, string> = { 노트북: "NB", 모니터: "MN", 태블릿: "TB", 카메라: "CM", 빔프로젝터: "PJ" };
export const categories = options(Object.keys(prefixes));
export const locations = options(["본사 비품실", "본사 5층 회의실", "판교 창고"]);
export const people = options(["정유진", "박준호", "한서진", "이도현", "오지훈", "윤지호", "최하늘"]);
export const disposeReasons = options(["고장으로 수리 불가", "사용 기한 만료", "분실"]);
export const differences: { value: Difference; label: string }[] = [
  { value: "missing", label: "찾을 수 없음" },
  { value: "location", label: "보관 장소가 다름" },
  { value: "holder", label: "다른 사람이 사용 중" },
  { value: "damaged", label: "파손됨" },
];

const day = (offset: number) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return dateOf(date);
};

/** 반납 지연이 항상 보이도록 오늘을 기준으로 날짜를 정합니다. */
export function createAssets(): Asset[] {
  const rows: [id: string, name: string, category: string, location: number, holder?: string, due?: number][] = [
    ["NB-0231", "맥북 프로 14", "노트북", 0, "박준호", 12],
    ["NB-0232", "맥북 프로 14", "노트북", 0],
    ["NB-0233", "그램 16", "노트북", 0, "정유진", -3],
    ["NB-0234", "그램 16", "노트북", 2],
    ["NB-0218", "씽크패드 T14", "노트북", 0],
    ["MN-0107", "27인치 4K 모니터", "모니터", 0, "한서진", 40],
    ["MN-0108", "27인치 4K 모니터", "모니터", 0],
    ["MN-0109", "34인치 와이드 모니터", "모니터", 2],
    ["TB-0052", "아이패드 에어", "태블릿", 0, "이도현", 1],
    ["TB-0053", "아이패드 에어", "태블릿", 0],
    ["CM-0014", "미러리스 카메라", "카메라", 0, "오지훈", 5],
    ["CM-0015", "액션 카메라", "카메라", 2],
    ["PJ-0006", "휴대용 빔프로젝터", "빔프로젝터", 1],
  ];
  const assets = rows.map(([id, name, category, place, holder, due], index): Asset => {
    const location = locations[place].value, acquired = day(-420 + index * 9);
    const history: HistoryEntry[] = [{ id: `${id}-1`, at: `${acquired} 10:00`, by: me, kind: "registered", text: `${location}에 등록` }];
    if (holder) history.unshift({ id: `${id}-2`, at: `${day(due! - 30)} 14:20`, by: colleague, kind: "lent", text: `${holder}님에게 대여 · ${day(due!)} 반납 예정` });
    return {
      id, name, category, serial: `SN${(index + 3) * 7919}`, acquiredOn: acquired, location, status: holder ? "lent" : "available",
      holder: holder ?? null, dueOn: holder ? day(due!) : null, issue: null, version: 1, history,
    };
  });
  const old = assets.find((asset) => asset.id === "NB-0218")!;
  const disposed: Asset = {
    ...old, status: "disposed", version: 2,
    history: [{ id: "NB-0218-2", at: `${day(-20)} 16:05`, by: me, kind: "disposed", text: "고장으로 수리 불가", note: "메인보드 고장. 저장 장치 파기 확인." }, ...old.history],
  };
  return assets.map((asset) => (asset === old ? disposed : asset));
}

export function createStocktake(assets: Asset[]): Stocktake {
  return { id: "ST-1", name: `${day(-1)} 정기 실사`, targets: assets.filter((asset) => asset.status !== "disposed").map((asset) => asset.id), checks: {}, closedOn: null };
}
