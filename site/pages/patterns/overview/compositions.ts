/** One block of the schematic. Its name is also its grid area. */
export type DiagramBlock = {
  area: string;
  label: string;
  kind: "fields" | "rows" | "picked" | "detail" | "tree" | "tabs" | "form" | "actions" | "cards" | "metrics" | "chart" | "total";
};

export type Composition = {
  /** Heading id, shared as #/patterns/overview?section=<id>. */
  id: string;
  title: string;
  /** What the screen is made of. */
  layout: string;
  /** The behavior to try on the live screen. */
  action: string;
  /** Rows of grid-template-areas, from top to bottom. */
  areas: string;
  /** grid-template-columns and grid-template-rows of the schematic. */
  columns: string;
  rows: string;
  blocks: DiagramBlock[];
  /** Key of the copied source in dist/complete-examples.json. */
  source: string;
  /** Pattern document that explains the screen in depth. */
  pattern?: { href: string; title: string; note: string };
  /** Rules of a screen without its own pattern document, shown above its code. */
  rules?: { title: string; items: string[] };
};

/**
 * The ten compositions in the order they are compared. A screen that already has a pattern
 * document reuses its demo and source; the others live next to this file.
 */
export const compositions = {
  query: {
    id: "composition-query",
    title: "기본 조회형",
    layout: "검색 조건 + 프로젝트 목록",
    action: "조건을 적용하면 결과가 바뀝니다.",
    areas: '"filter" "list"',
    columns: "minmax(0, 1fr)",
    rows: "auto minmax(0, 1fr)",
    blocks: [
      { area: "filter", label: "검색 조건", kind: "fields" },
      { area: "list", label: "목록", kind: "rows" },
    ],
    source: "patterns/project-list",
    pattern: {
      href: "#/patterns/project-list",
      title: "조회와 목록",
      note: "‘다음 응답’과 ‘요청 기록’은 느린 조회와 실패를 확인하는 예제 제어입니다.",
    },
  },
  masterDetail: {
    id: "composition-master-detail",
    title: "마스터·디테일형",
    layout: "왼쪽 목록 + 오른쪽 상세",
    action: "선택한 행의 상세가 바뀝니다.",
    areas: '"list detail"',
    columns: "minmax(0, 2fr) minmax(0, 3fr)",
    rows: "minmax(0, 1fr)",
    blocks: [
      { area: "list", label: "목록", kind: "picked" },
      { area: "detail", label: "상세", kind: "detail" },
    ],
    source: "patterns/master-detail",
    pattern: {
      href: "#/patterns/master-detail",
      title: "목록과 상세 분할",
      note: "‘다음 상세 응답’과 ‘상세 요청 기록’은 느린 조회와 실패를 확인하는 예제 제어입니다.",
    },
  },
  topBottom: {
    id: "composition-top-bottom",
    title: "상하 분할형",
    layout: "상단 주문 목록 + 하단 주문 품목",
    action: "주문을 바꾸면 하단 품목이 바뀝니다.",
    areas: '"orders" "items"',
    columns: "minmax(0, 1fr)",
    rows: "minmax(0, 1fr) minmax(0, 1fr)",
    blocks: [
      { area: "orders", label: "주문 목록", kind: "picked" },
      { area: "items", label: "주문 품목", kind: "rows" },
    ],
    source: "patterns/overview/order-items",
  },
  treeList: {
    id: "composition-tree-list",
    title: "트리·목록형",
    layout: "왼쪽 조직도 + 오른쪽 사용자 목록",
    action: "부서를 고르면 소속 사용자가 표시됩니다.",
    areas: '"tree list"',
    columns: "minmax(0, 1fr) minmax(0, 2fr)",
    rows: "minmax(0, 1fr)",
    blocks: [
      { area: "tree", label: "조직도", kind: "tree" },
      { area: "list", label: "사용자 목록", kind: "rows" },
    ],
    source: "patterns/overview/org-users",
  },
  searchTabs: {
    id: "composition-search-tabs",
    title: "검색·탭형",
    layout: "공통 검색 조건 + 상태별 결과 탭",
    action: "탭을 바꿔도 조회 조건을 유지합니다.",
    areas: '"filter" "tabs"',
    columns: "minmax(0, 1fr)",
    rows: "auto minmax(0, 1fr)",
    blocks: [
      { area: "filter", label: "공통 검색 조건", kind: "fields" },
      { area: "tabs", label: "상태별 결과", kind: "tabs" },
    ],
    source: "patterns/overview/request-tabs",
  },
  listDrawer: {
    id: "composition-list-drawer",
    title: "목록·Drawer형",
    layout: "목록 + 오른쪽 편집 패널",
    action: "패널을 닫으면 열었던 행으로 돌아옵니다.",
    areas: '"list drawer"',
    columns: "minmax(0, 3fr) minmax(0, 2fr)",
    rows: "minmax(0, 1fr)",
    blocks: [
      { area: "list", label: "목록", kind: "picked" },
      { area: "drawer", label: "편집 패널", kind: "form" },
    ],
    source: "patterns/project-detail",
    pattern: {
      href: "#/patterns/project-detail",
      title: "상세 조회와 수정",
      note: "‘다음 저장 1회 실패’는 저장 실패와 재시도를 확인하는 예제 제어입니다.",
    },
  },
  basicForm: {
    id: "composition-basic-form",
    title: "기본 입력형",
    layout: "구역별 필드 + 하단 작업 버튼",
    action: "입력한 값을 저장하거나 취소합니다.",
    areas: '"first" "second" "actions"',
    columns: "minmax(0, 1fr)",
    rows: "minmax(0, 1fr) minmax(0, 1fr) auto",
    blocks: [
      { area: "first", label: "기본 정보", kind: "form" },
      { area: "second", label: "담당자", kind: "form" },
      { area: "actions", label: "작업 버튼", kind: "actions" },
    ],
    source: "patterns/overview/partner-form",
  },
  orderForm: {
    id: "composition-order-form",
    title: "복합 입력형",
    layout: "주문 기본 정보 + 품목 표 + 합계",
    action: "품목을 추가·삭제하거나 수량을 바꾸면 합계가 갱신됩니다.",
    areas: '"info total" "lines total"',
    columns: "minmax(0, 5fr) minmax(0, 2fr)",
    rows: "auto minmax(0, 1fr)",
    blocks: [
      { area: "info", label: "주문 기본 정보", kind: "fields" },
      { area: "lines", label: "품목 표", kind: "rows" },
      { area: "total", label: "합계", kind: "total" },
    ],
    source: "patterns/overview/order-form",
    rules: {
      title: "품목 입력 규칙",
      items: [
        "행은 순서나 품목 코드가 아니라 고유한 ID로 구분합니다. 가운데 행을 지워도 다른 행의 입력이 섞이지 않습니다.",
        "품목을 추가하면 새 행의 품목 선택으로 이동합니다. 삭제하면 다음 행으로, 마지막 행이었으면 앞 행으로, 남은 행이 없으면 품목 추가로 이동합니다.",
        "품목을 고르지 않은 새 행은 합계에 더하지 않고, 등록할 때 선택하도록 안내합니다. 빈 행을 자동으로 지우지 않습니다.",
        "같은 품목을 두 번 고르면 뒤의 행에 바로 표시합니다. 수량을 자동으로 합치지 않습니다.",
        "수량은 1~999입니다. 범위를 벗어난 값을 고칠 때까지 합계는 마지막으로 확인한 수량으로 계산하고, 주문은 등록하지 않습니다.",
        "등록할 때는 위에서부터 첫 오류로 이동합니다. 품목이 하나도 없으면 등록하지 않고 품목 추가로 이동합니다.",
      ],
    },
  },
  cardList: {
    id: "composition-card-list",
    title: "카드 목록형",
    layout: "검색 조건 + 설비 상태 카드",
    action: "상태별로 카드를 좁혀 봅니다.",
    areas: '"filter" "cards"',
    columns: "minmax(0, 1fr)",
    rows: "auto minmax(0, 1fr)",
    blocks: [
      { area: "filter", label: "검색 조건", kind: "fields" },
      { area: "cards", label: "설비 카드", kind: "cards" },
    ],
    source: "patterns/overview/equipment-cards",
  },
  dashboard: {
    id: "composition-dashboard",
    title: "대시보드형",
    layout: "요약 지표 + 차트 + 현황 표",
    action: "기간을 바꾸면 세 영역이 함께 갱신됩니다.",
    areas: '"metrics" "chart" "table"',
    columns: "minmax(0, 1fr)",
    rows: "auto minmax(0, 1fr) minmax(0, 1fr)",
    blocks: [
      { area: "metrics", label: "요약 지표", kind: "metrics" },
      { area: "chart", label: "차트", kind: "chart" },
      { area: "table", label: "현황 표", kind: "rows" },
    ],
    source: "patterns/dashboard",
    pattern: {
      href: "#/patterns/dashboard",
      title: "대시보드",
      note: "‘조회 실패 재현’은 오류와 재시도를 확인하는 예제 제어입니다.",
    },
  },
} satisfies Record<string, Composition>;

export type CompositionKey = keyof typeof compositions;
export const compositionKeys = Object.keys(compositions) as CompositionKey[];

/** Documents of the public components the copied screens import, by the start of the export name. */
const componentDocuments: Record<string, string> = {
  Alert: "components/alert",
  Avatar: "components/avatar",
  BarChart: "components/charts",
  Box: "components/box",
  Button: "components/buttons",
  Caption: "components/typography",
  Card: "components/card",
  Checkbox: "components/selection",
  Chip: "components/chips",
  DataGrid: "components/data-grid",
  DatePicker: "components/date-picker",
  DateRangePicker: "components/date-picker",
  Drawer: "components/drawer",
  FilterBar: "components/filter-bar",
  Grid: "components/grid",
  Heading: "components/typography",
  IconButton: "components/icon-button",
  Icons: "foundations/icons",
  NumberField: "components/number-fields",
  Progress: "components/progress",
  Segmented: "components/segmented",
  SearchSelect: "components/select",
  Select: "components/select",
  SelectableList: "components/list",
  Skeleton: "components/skeleton",
  Spinner: "components/spinner",
  Splitter: "components/splitter",
  Table: "components/table",
  Tabs: "components/tabs",
  TextArea: "components/text-fields",
  TextField: "components/text-fields",
  Tree: "components/tree",
};
const componentNames = Object.keys(componentDocuments).sort((a, b) => b.length - a.length);

/**
 * Components a copied source imports, read from the import itself so the list cannot drift
 * from the code. Parts such as TableRow are listed under the component that owns them.
 */
export function usedComponents(code: string): { name: string; route?: string }[] {
  const block = code.match(/import\s*\{([^}]*)\}\s*from\s*["']@idenflu\/idf-ui-react["']/)?.[1] ?? "";
  const found = new Set<string>();
  if (/from\s*["']@idenflu\/idf-ui-react\/icons(?:\/dynamic)?["']/.test(code)) found.add("Icons");
  for (const item of block.split(",").map((part) => part.trim())) {
    if (!item || item.startsWith("type ")) continue;
    // A component without a registered document is still listed, only without a link.
    found.add(componentNames.find((name) => item.startsWith(name)) ?? item);
  }
  return [...found].sort().map((name) => ({ name, route: componentDocuments[name] }));
}
