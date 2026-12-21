import type { FillIconName, IconName } from "@idenflu/idf-ui-react";

/**
 * Catalog metadata for the Foundations icon list.
 * Name patterns keep the previous single category of general icons. Equipment and
 * logistics membership is listed explicitly so one icon can appear in several
 * categories while the full list still shows every icon once.
 */
export const allIconsCategory = "전체";
export const fallbackIconCategory = "상태·기타";

type PatternCategory = { label: string; pattern: RegExp };
type ListedCategory = { label: string; names: readonly IconName[] };

const patternCategories: readonly PatternCategory[] = [
  {
    label: "탐색·화살표",
    pattern:
      /^(arrow|keyboard|chevrons|home|menu|external-link|panel|search|zoom)/,
  },
  {
    label: "파일·편집",
    pattern:
      /^(file|folder|clipboard|copy|edit|pen|save|trash|archive|attachment|upload|download|printer|undo|redo|crop|text|line-height)/,
  },
  {
    label: "사용자·보안",
    pattern: /^(user|shield|lock|unlock|key$|login|logout|hierarchy)/,
  },
  {
    label: "데이터·화면",
    // `sort` is bounded so the logistics `sorter` and `sorting` icons stay out of this group.
    pattern:
      /^(chart|table|list|grid|columns|rows|dashboard|database|server|cloud|layers|trending|activity|sort(?:-|$)|filter|sliders|settings|tree|maximize|minimize)/,
  },
  {
    label: "소통·미디어",
    pattern:
      /^(bell|chat|message|mail|inbox|send|image|camera|video|mic|phone|smartphone|monitor|at-sign|qr-code|barcode|play|pause|heart|star|bookmark|share|link|plug|wifi|scan)/,
  },
];

const conveyorIcons = [
  "conveyor",
  "conveyor-belt",
  "conveyor-roller",
  "conveyor-chain",
  "conveyor-curve",
  "conveyor-junction",
] as const satisfies readonly IconName[];
// Automated transport equipment belongs to both equipment and logistics.
const sharedEquipmentIcons = [
  ...conveyorIcons,
  "agv",
  "amr",
  "lift",
  "sorter",
] as const satisfies readonly IconName[];

const listedCategories: readonly ListedCategory[] = [
  {
    label: "설비",
    names: [
      ...sharedEquipmentIcons,
      "factory",
      "wrench",
      "gauge",
      "thermometer",
      "zap",
      "power",
      "activity",
      "motor",
      "sensor",
      "roller",
      "gear",
      "valve",
      "pump",
      "robot-arm",
      "emergency-stop",
      "preventive-maintenance",
      "fault",
      "vibration",
      "pressure",
    ],
  },
  {
    label: "물류",
    names: [
      ...sharedEquipmentIcons,
      "truck",
      "package",
      "warehouse",
      "barcode",
      "qr-code",
      "scan-line",
      "forklift",
      "pallet",
      "storage-rack",
      "platform-cart",
      "cargo-container",
      "inbound",
      "outbound",
      "picking",
      "sorting",
      "packing",
      "returns",
    ],
  },
];

export const iconCategoryLabels: readonly string[] = [
  ...patternCategories.map((item) => item.label),
  ...listedCategories.map((item) => item.label),
  fallbackIconCategory,
];

export interface IconDescription {
  /** Short Korean purpose shown in the catalog. */
  label: string;
  /** Korean and English words people type to find the icon. */
  keywords: readonly string[];
}

/** Korean purpose and search words for equipment and logistics icons. */
export const iconDescriptions: Partial<Record<IconName, IconDescription>> = {
  conveyor: { label: "컨베이어 설비", keywords: ["컨베이어", "이송 설비"] },
  wrench: { label: "점검·정비", keywords: ["정비", "점검", "수리", "공구", "렌치"] },
  factory: { label: "공장·생산 시설", keywords: ["공장", "생산", "제조", "시설"] },
  gauge: { label: "계기·부하", keywords: ["계기", "게이지", "부하", "속도"] },
  thermometer: { label: "온도", keywords: ["온도", "온도계"] },
  zap: { label: "전력·에너지", keywords: ["전력", "전기", "에너지"] },
  power: { label: "전원", keywords: ["전원", "켜기", "끄기"] },
  activity: { label: "가동·신호", keywords: ["가동", "신호", "모니터링"] },
  truck: { label: "운송·배송", keywords: ["트럭", "운송", "배송", "화물차"] },
  package: { label: "상자·화물", keywords: ["상자", "박스", "화물", "택배", "패키지"] },
  warehouse: { label: "창고·재고", keywords: ["창고", "재고", "보관", "물류 센터"] },
  barcode: { label: "바코드", keywords: ["바코드", "식별"] },
  "qr-code": { label: "QR 코드", keywords: ["QR 코드", "큐알"] },
  "scan-line": { label: "스캔·판독", keywords: ["스캔", "스캐너", "판독"] },
  motor: { label: "모터·구동부", keywords: ["모터", "전동기", "구동", "구동 모터"] },
  sensor: { label: "센서·감지", keywords: ["센서", "감지", "광전 센서", "근접 센서"] },
  roller: { label: "롤러 부품", keywords: ["롤러", "드럼", "축"] },
  gear: { label: "기어·동력 전달", keywords: ["기어", "톱니", "감속기", "동력 전달"] },
  valve: { label: "밸브·유량 개폐", keywords: ["밸브", "개폐", "유량"] },
  pump: { label: "펌프·유체 이송", keywords: ["펌프", "유체", "토출"] },
  "robot-arm": { label: "로봇팔", keywords: ["로봇팔", "로봇 암", "로봇", "협동 로봇"] },
  agv: { label: "무인 운반차(AGV)", keywords: ["AGV", "무인 운반차", "유도 주행", "경로 주행"] },
  amr: { label: "자율 이동 로봇(AMR)", keywords: ["AMR", "자율 이동 로봇", "자율 주행", "이동 로봇"] },
  lift: { label: "리프트·승강", keywords: ["리프트", "승강", "승강기", "수직 반송"] },
  sorter: { label: "소터·자동 분류기", keywords: ["소터", "자동 분류기", "분류기", "분기 배출"] },
  "conveyor-belt": { label: "벨트형 컨베이어", keywords: ["컨베이어", "벨트", "벨트형"] },
  "conveyor-roller": { label: "롤러형 컨베이어", keywords: ["컨베이어", "롤러", "롤러형"] },
  "conveyor-chain": { label: "체인형 컨베이어", keywords: ["컨베이어", "체인", "체인형"] },
  "conveyor-curve": { label: "곡선형 컨베이어", keywords: ["컨베이어", "곡선", "곡선형", "커브"] },
  "conveyor-junction": { label: "분기·합류 컨베이어", keywords: ["컨베이어", "분기", "합류", "정션"] },
  forklift: { label: "지게차", keywords: ["지게차", "포크리프트", "하역"] },
  pallet: { label: "팔레트", keywords: ["팔레트", "파렛트"] },
  "storage-rack": { label: "적재 랙", keywords: ["랙", "적재 랙", "선반", "로케이션"] },
  "platform-cart": { label: "운반 카트", keywords: ["카트", "운반 카트", "대차"] },
  "cargo-container": { label: "화물 컨테이너", keywords: ["컨테이너", "화물 컨테이너", "해상 운송", "수출입"] },
  inbound: { label: "입고", keywords: ["입고", "입하", "반입"] },
  outbound: { label: "출고", keywords: ["출고", "출하", "반출", "발송"] },
  picking: { label: "피킹", keywords: ["피킹", "집품", "꺼내기"] },
  sorting: { label: "분류 작업", keywords: ["분류", "분류 작업", "구분", "소팅"] },
  packing: { label: "포장 작업", keywords: ["포장", "포장 작업", "패킹"] },
  returns: { label: "반품", keywords: ["반품", "회수", "반송"] },
  "emergency-stop": { label: "비상 정지", keywords: ["비상 정지", "긴급 정지", "정지 버튼", "E-Stop"] },
  "preventive-maintenance": { label: "예방 정비", keywords: ["예방 정비", "정기 점검", "계획 정비", "보전"] },
  fault: { label: "고장", keywords: ["고장", "결함", "설비 이상", "장애"] },
  vibration: { label: "진동", keywords: ["진동", "떨림", "진동 감시"] },
  pressure: { label: "압력", keywords: ["압력", "압력계", "공압", "유압"] },
};

export interface FacilityLogisticsIconGroup {
  id: string;
  label: string;
  description: string;
  names: readonly IconName[];
}

/** The 32 equipment and logistics icons added together, in the order of the request. */
export const facilityLogisticsIconGroups: readonly FacilityLogisticsIconGroup[] = [
  {
    id: "parts",
    label: "설비·부품",
    description: "구동·감지·동력 전달과 유체 제어 부품",
    names: ["motor", "sensor", "roller", "gear", "valve", "pump"],
  },
  {
    id: "automation",
    label: "자동화 설비",
    description: "AGV는 바닥 유도선을, AMR은 주변 감지를 표시합니다.",
    names: ["robot-arm", "agv", "amr", "lift", "sorter"],
  },
  {
    id: "conveyors",
    label: "컨베이어",
    description: "기존 conveyor는 설비 전체를, 세부 유형은 이송 방식과 배치를 나타냅니다.",
    names: ["conveyor-belt", "conveyor-roller", "conveyor-chain", "conveyor-curve", "conveyor-junction"],
  },
  {
    id: "equipment",
    label: "물류 장비",
    description: "하역·적재·운반·보관 장비",
    names: ["forklift", "pallet", "storage-rack", "platform-cart", "cargo-container"],
  },
  {
    id: "operations",
    label: "물류 작업",
    description: "입고는 상자로 들어오는 화살표, 출고는 상자에서 나가는 화살표입니다. package는 물품, packing은 포장 작업입니다.",
    names: ["inbound", "outbound", "picking", "sorting", "packing", "returns"],
  },
  {
    id: "maintenance",
    label: "설비 관리",
    description: "정지·정비·고장과 계측 항목",
    names: ["emergency-stop", "preventive-maintenance", "fault", "vibration", "pressure"],
  },
];

export interface FillIconGroup {
  id: string;
  label: string;
  usage: string;
  names: readonly FillIconName[];
}

/** The 22 icons with a Fill drawing, grouped by the state that uses Fill. */
export const fillIconGroups: readonly FillIconGroup[] = [
  { id: "toggles", label: "선택 토글", usage: "북마크 저장, 즐겨찾기 등록, 좋아요 선택, 항목 고정", names: ["bookmark", "star", "heart", "pin"] },
  { id: "filter", label: "필터 적용", usage: "필터 조건이 하나 이상 적용된 상태", names: ["filter"] },
  { id: "project-menu", label: "홈·프로젝트 메뉴", usage: "홈·대시보드나 프로젝트 목록에서 현재 메뉴", names: ["home", "dashboard", "grid", "folder", "clock"] },
  { id: "admin-menu", label: "일정·관리 메뉴", usage: "점검 일정, 멤버, 권한, 설정, 알림 중 현재 위치", names: ["calendar", "user", "shield-check", "settings", "bell"] },
  { id: "results", label: "결과·안내", usage: "안내, 성공, 주의, 오류를 문구와 함께 강조", names: ["info", "check-circle", "warning", "x-circle"] },
  { id: "work-states", label: "작업 상태", usage: "보류, 비활성, 차단을 문구와 함께 강조", names: ["pause-circle", "minus-circle", "ban"] },
];

export const fillIconNames: readonly FillIconName[] = fillIconGroups.flatMap((group) => group.names);

/** Whether the name has a Fill drawing, so `<Icon variant="fill">` can be used with it. */
export function supportsFill(name: string): name is FillIconName {
  return (fillIconNames as readonly string[]).includes(name);
}

/** Every category an icon belongs to, in the filter order. */
export function iconCategoriesOf(name: string): string[] {
  const matched = patternCategories.find((item) => item.pattern.test(name));
  const result = matched ? [matched.label] : [];
  for (const item of listedCategories) {
    if ((item.names as readonly string[]).includes(name)) result.push(item.label);
  }
  return result.length ? result : [fallbackIconCategory];
}

const compact = (value: string) => value.toLowerCase().replace(/\s+/g, "");

export interface IconCatalogItem {
  name: string;
  component: string;
}

/** Matches English names, component names, categories and Korean words, ignoring spaces in Korean phrases. */
export function matchesIconQuery(item: IconCatalogItem, query: string) {
  const term = query.trim().toLowerCase();
  if (!term) return true;
  const description = iconDescriptions[item.name as IconName];
  const fields = [
    item.name,
    item.component,
    ...iconCategoriesOf(item.name),
    ...(description ? [description.label, ...description.keywords] : []),
  ];
  if (fields.join(" ").toLowerCase().includes(term)) return true;
  const compactTerm = compact(term);
  return fields.some((field) => compact(field).includes(compactTerm));
}

/** Items shown for a category filter and search term. Each icon appears at most once. */
export function filterIcons<T extends IconCatalogItem>(
  items: readonly T[],
  category: string,
  query: string,
) {
  return items.filter(
    (item) =>
      (category === allIconsCategory || iconCategoriesOf(item.name).includes(category)) &&
      matchesIconQuery(item, query),
  );
}
