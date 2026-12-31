/*
 * Implementation-independent descriptions of the design tokens: Korean labels and text,
 * search terms and the documents that show them in use. Values come from each
 * implementation's generated data, so nothing here repeats a default value.
 *
 * Only types are imported, so pages, other documents and Node tests can reuse it.
 */
import type { OverrideScope, TokenDescription, TokenTier } from "./model";

type Option = { value: string; label: string; terms: string };
type RoleOption = Option & { topic: string };
type Example = { label: string; route: string };

export const tokenTopics: readonly Option[] = [
  { value: "color", label: "색상", terms: "color colour 색 컬러" },
  { value: "space", label: "간격", terms: "space spacing gap margin padding 여백 간격 공백" },
  { value: "typography", label: "글자", terms: "typography font text 타이포그래피 글꼴 폰트 글자" },
  { value: "control", label: "컨트롤", terms: "control size height radius 컨트롤 크기 높이 모서리" },
  { value: "elevation", label: "그림자", terms: "elevation shadow 그림자 고도 깊이" },
  { value: "motion", label: "모션", terms: "motion animation transition duration easing 모션 애니메이션 전환" },
  { value: "layer", label: "레이어", terms: "layer z-index stacking 레이어 쌓임 순서" },
];

export const tokenRoles: readonly RoleOption[] = [
  { value: "palette", topic: "color", label: "원시 팔레트", terms: "palette primitive scale 팔레트 원색" },
  { value: "surface", topic: "color", label: "배경·표면", terms: "background surface canvas 배경 표면 바탕" },
  { value: "text", topic: "color", label: "텍스트", terms: "text foreground 글자색 텍스트" },
  { value: "border", topic: "color", label: "테두리", terms: "border divider outline 테두리 경계 구분선" },
  { value: "focus", topic: "color", label: "포커스", terms: "focus ring outline 포커스" },
  { value: "action", topic: "color", label: "동작", terms: "action primary secondary button 동작 버튼" },
  { value: "feedback", topic: "color", label: "상태", terms: "feedback status 상태 피드백" },
  { value: "control-color", topic: "color", label: "컨트롤 색", terms: "control 컨트롤" },
  { value: "space-unit", topic: "space", label: "기준 단위", terms: "unit base 기준 단위" },
  { value: "space-scale", topic: "space", label: "간격 단계", terms: "scale step 단계" },
  { value: "font-family", topic: "typography", label: "글꼴", terms: "font family typeface 글꼴 서체" },
  { value: "font-weight", topic: "typography", label: "굵기", terms: "font weight 굵기 두께" },
  { value: "font-size", topic: "typography", label: "글자 크기", terms: "font size 글자 크기" },
  { value: "line-height", topic: "typography", label: "행간", terms: "line height leading 행간 줄 높이" },
  { value: "control-size", topic: "control", label: "크기", terms: "size height padding 크기 높이 패딩" },
  { value: "control-shape", topic: "control", label: "모양", terms: "radius corner shape 모서리 둥글기" },
  { value: "shadow", topic: "elevation", label: "그림자", terms: "shadow box-shadow 그림자" },
  { value: "duration", topic: "motion", label: "시간", terms: "duration time 시간 속도" },
  { value: "easing", topic: "motion", label: "곡선", terms: "easing timing function curve 곡선 가속" },
  { value: "stacking", topic: "layer", label: "쌓임 순서", terms: "z-index stacking order 쌓임 순서" },
];

const topicLabels = new Map(tokenTopics.map(topic => [topic.value, topic]));
const roleLabels = new Map(tokenRoles.map(role => [role.value, role]));
export const tokenTopicLabel = (value: string) => topicLabels.get(value)?.label ?? value;
export const tokenRoleLabel = (value: string) => roleLabels.get(value)?.label ?? value;
/** Topic and role words take part in the search, so 간격 finds every spacing token. */
const groupTerms = (topic: string, role: string) => `${topicLabels.get(topic)?.terms ?? ""} ${roleLabels.get(role)?.terms ?? ""}`;

// Documents that show a topic in use. Routes are checked against routes.json by the site tests.
const examples: Record<string, readonly Example[]> = {
  color: [{ label: "색상", route: "foundations/colors" }],
  feedback: [{ label: "색상", route: "foundations/colors" }, { label: "Badge", route: "components/badge" }, { label: "Alert", route: "components/alert" }],
  focus: [{ label: "상태", route: "foundations/states" }, { label: "색상", route: "foundations/colors" }],
  space: [{ label: "Spacing", route: "foundations/spacing" }, { label: "사이즈", route: "foundations/sizes" }, { label: "Grid", route: "components/grid" }, { label: "Box", route: "components/box" }],
  typography: [{ label: "타이포그래피", route: "foundations/typography" }],
  control: [{ label: "Border & Radius", route: "foundations/border-radius" }, { label: "사이즈", route: "foundations/sizes" }, { label: "Button", route: "components/buttons" }, { label: "Text field", route: "components/text-fields" }],
  elevation: [{ label: "Elevation", route: "foundations/elevation" }, { label: "Popover", route: "components/popover" }, { label: "Toast", route: "components/toast" }, { label: "Dialog", route: "components/dialog" }],
  motion: [{ label: "Motion", route: "foundations/motion" }, { label: "상태", route: "foundations/states" }, { label: "Accordion", route: "components/accordion" }],
  layer: [{ label: "Elevation", route: "foundations/elevation" }, { label: "Toast", route: "components/toast" }, { label: "Dialog", route: "components/dialog" }, { label: "Tooltip", route: "components/tooltip" }],
};

const hues: Record<string, { label: string; terms: string }> = {
  neutral: { label: "중립 회색", terms: "neutral gray grey 회색 무채색" },
  blue: { label: "블루", terms: "blue 파랑 파란색" },
  red: { label: "레드", terms: "red 빨강 빨간색" },
  green: { label: "그린", terms: "green 초록 초록색" },
  amber: { label: "앰버", terms: "amber yellow 노랑 호박색" },
  orange: { label: "오렌지", terms: "orange 주황색 주황" },
  violet: { label: "바이올렛", terms: "violet purple 보라색 보라" },
  slate: { label: "슬레이트", terms: "slate 푸른 회색 청회색" },
  brand: { label: "브랜드", terms: "brand 브랜드" },
};

type Entry = [label: string, description: string, terms?: string, components?: readonly string[]];

// Semantic colors keep the meaning of colors.css; see docs/reference/react-components.md.
const surfaces: Record<string, Entry> = {
  canvas: ["화면 바탕", "문서와 앱 화면의 가장 아래 배경입니다.", "page background 페이지 배경"],
  surface: ["회색 영역", "카드와 패널 안에서 구역을 나누는 중립 배경입니다.", "neutral area 구역"],
  "surface-raised": ["떠 있는 표면", "카드, 패널, 팝업처럼 바탕 위에 놓이는 표면의 배경입니다.", "card panel popup 카드 패널 팝업", ["Card", "Popover", "Dialog"]],
  "surface-hover": ["표면 호버", "목록 항목과 메뉴처럼 누를 수 있는 표면에 포인터를 올렸을 때의 배경입니다.", "hover 마우스 오버"],
  "surface-pressed": ["표면 누름", "누를 수 있는 표면을 누르는 동안의 배경입니다.", "pressed active 눌림"],
  "surface-selected": ["선택 표면", "선택된 행과 옵션의 배경입니다.", "selected 선택", ["DataGrid", "Select", "Tree"]],
  "surface-selected-hover": ["선택 표면 호버", "선택된 행과 옵션에 포인터를 올렸을 때의 배경입니다. 위의 텍스트 대비를 유지합니다.", "selected hover 선택 호버"],
  "surface-readonly": ["읽기 전용 표면", "기본형 읽기 전용 필드의 배경입니다. 편집할 수 있는 필드보다 한 단계 가라앉습니다.", "readonly 읽기 전용"],
  "surface-disabled": ["비활성 표면", "비활성 컨트롤의 배경입니다.", "disabled 비활성"],
  "surface-inverse": ["반전 표면", "툴팁처럼 주변과 반대 명도로 표시하는 표면입니다. 위에는 --ids-text-on-color를 씁니다.", "inverse tooltip 반전 툴팁", ["Tooltip"]],
  "overlay-backdrop": ["오버레이 배경", "모달 Dialog와 Drawer 뒤의 화면을 가리는 반투명 배경입니다.", "overlay backdrop scrim modal 딤 모달", ["Dialog", "Drawer"]],
};
const texts: Record<string, Entry> = {
  text: ["본문 텍스트", "본문과 제목의 기본 글자색입니다.", "body foreground 본문 글자"],
  "text-secondary": ["보조 텍스트", "설명과 보조 정보의 글자색입니다.", "secondary description 설명"],
  "text-muted": ["흐린 텍스트", "자리 표시자와 덜 중요한 정보의 글자색입니다. 바탕과 회색 영역에서 대비를 유지합니다.", "muted placeholder 자리 표시자"],
  "text-on-color": ["색 위 텍스트", "주요 색 채움과 반전 표면 위의 글자색입니다.", "on color inverse 채움 위"],
  "text-disabled": ["비활성 텍스트", "비활성 컨트롤의 글자색입니다.", "disabled 비활성"],
  "text-readonly": ["읽기 전용 텍스트", "읽기 전용 입력값의 글자색입니다. 본문과 같은 색이며 비활성과 달리 대비를 유지합니다.", "readonly 읽기 전용"],
  "text-accent": ["강조 텍스트", "선택된 탭과 트리처럼 강조하는 글자색입니다.", "accent link 강조 링크", ["Segmented", "Tree"]],
  "text-danger": ["위험 텍스트", "오류 메시지와 삭제 메뉴의 글자색입니다.", "danger error 오류 에러", ["TextField", "DropdownMenu"]],
};
const borders: Record<string, Entry> = {
  border: ["기본 테두리", "영역을 나누는 약한 구조선입니다.", "divider 구분선", ["Divider", "Card"]],
  "border-strong": ["선명한 테두리", "버튼 외곽선처럼 컨트롤을 식별하는 더 선명한 경계입니다.", "strong 선명"],
  "border-hover": ["테두리 호버", "포인터를 올린 컨트롤의 경계입니다.", "hover 호버"],
  "border-subtle": ["약한 테두리", "표 안의 행 구분처럼 가장 약한 경계입니다.", "subtle 약한"],
  "border-accent": ["강조 테두리", "선택되거나 강조한 컨트롤의 경계입니다.", "accent selected 선택"],
  "border-danger": ["위험 테두리", "오류 상태 입력의 경계입니다.", "danger error 오류", ["TextField"]],
  "border-disabled": ["비활성 테두리", "비활성 컨트롤의 경계입니다.", "disabled 비활성"],
  "border-dark": ["짙은 테두리", "주변보다 짙게 구분하는 경계입니다.", "dark 짙은"],
};
const focuses: Record<string, Entry> = {
  focus: ["포커스", "키보드 포커스 링의 색입니다.", "focus ring keyboard 포커스 링 키보드"],
  "focus-on-danger": ["위험 영역 포커스", "오류 상태와 위험 채움 위의 포커스 링 색입니다.", "focus danger error 오류 포커스"],
};
const controlColors: Record<string, Entry> = {
  "control-bg-hover": ["컨트롤 배경 호버", "버튼과 입력 컨트롤에 포인터를 올렸을 때의 배경입니다.", "hover 호버", ["Button", "IconButton"]],
  "control-bg-pressed": ["컨트롤 배경 누름", "버튼과 입력 컨트롤을 누르는 동안의 배경입니다.", "pressed 눌림", ["Button", "IconButton"]],
  "control-border": ["컨트롤 테두리", "슬라이더 트랙과 달력의 오늘 표시처럼 컨트롤을 식별하는 경계입니다.", "outline 외곽선", ["Slider", "DatePicker"]],
  "control-border-hover": ["컨트롤 테두리 호버", "포인터를 올린 컨트롤의 경계입니다.", "hover 호버", ["Button"]],
};

const actions: Record<string, { label: string; terms: string; components: readonly string[] }> = {
  primary: { label: "주요 색상", terms: "주요 색 주색 강조색 primary main brand accent 브랜드", components: ["Button", "Checkbox", "Switch"] },
  secondary: { label: "보조 색상", terms: "보조 색 secondary neutral", components: ["Button"] },
};
const statuses: Record<string, { label: string; terms: string; components: readonly string[] }> = {
  info: { label: "안내", terms: "info information 안내 정보", components: ["Alert", "Chip", "Badge"] },
  success: { label: "성공", terms: "success done complete 성공 완료", components: ["Alert", "Chip", "Badge", "Toast"] },
  warning: { label: "주의", terms: "warning caution 주의 경고", components: ["Alert", "Chip", "Badge"] },
  danger: { label: "위험", terms: "danger error destructive 위험 오류 삭제", components: ["Alert", "Chip", "Badge", "Button"] },
};
const steps: Record<string, [label: string, description: string, terms: string]> = {
  "": ["", "채움, 아이콘과 링크의 기본 색입니다.", "base fill 기본 채움"],
  graphic: ["표시색", "상태 아이콘, 진행률과 차트 구간에 쓰는 색입니다.", "graphic 표시색 아이콘 진행률 게이지"],
  hover: ["호버", "포인터를 올렸을 때의 채움입니다.", "hover 호버"],
  pressed: ["누름", "누르는 동안의 채움입니다.", "pressed active 눌림"],
  light: ["옅은 색", "바탕 쪽으로 한 단계 다가간 색으로, 경계와 보조 채움에 씁니다.", "light 옅은"],
  lighter: ["더 옅은 색", "바탕 쪽으로 두 단계 다가간 색입니다.", "lighter 더 옅은"],
  lightest: ["가장 옅은 색", "바탕에 가장 가까운 색으로, 상태 배경에 씁니다.", "lightest background 배경"],
  dark: ["짙은 색", "옅은 배경 위의 글자처럼 대비가 필요한 곳에 씁니다.", "dark 짙은"],
  darkest: ["가장 짙은 색", "보조 색 가운데 가장 대비가 큰 색입니다.", "darkest 가장 짙은"],
};

const fontWeights: Record<string, string> = { light: "가늘게", regular: "보통", medium: "중간", semibold: "약간 굵게", bold: "굵게" };
const typeRoles: Record<string, [label: string, description: string]> = {
  caption: ["캡션", "도움말과 캡션처럼 작은 글자에 씁니다. 기준 글자 크기에서 계산합니다."],
  body: ["본문", "본문 글자에 씁니다. 기준 값을 그대로 따릅니다."],
  title: ["제목", "카드와 구역 제목에 씁니다. 기준 값에서 계산합니다."],
  heading: ["섹션 제목", "섹션과 대화상자 제목에 씁니다. 기준값에서 계산합니다."],
  "page-title": ["페이지 제목", "Heading의 lg 크기에 씁니다. 기준값에서 계산합니다."],
  control: ["컨트롤", "버튼과 입력 안의 글자에 씁니다. 기준 행간에서 계산합니다."],
};

const motions: Record<string, Entry> = {
  "motion-fast": ["빠른 전환", "호버와 포커스처럼 짧은 상태 전환의 시간입니다.", "fast quick 빠른 짧은"],
  "motion-normal": ["보통 전환", "펼침과 접힘처럼 크기가 바뀌는 전환의 시간입니다.", "normal medium 보통"],
  "motion-slow": ["느린 전환", "패널처럼 큰 요소가 나타나는 전환의 시간입니다.", "slow 느린 긴"],
  "motion-easing": ["상태 전환 곡선", "호버, 포커스와 선택처럼 상태가 바뀌는 전환의 곡선입니다.", "ease in out 상태"],
  "motion-easing-out": ["나타남 곡선", "패널이 나타나거나 값이 자리를 잡는 전환의 곡선입니다.", "ease out appear 나타남 감속"],
};
const layers: Record<string, Entry> = {
  "z-focus": ["포커스 레이어", "포커스된 컨트롤이 겹친 이웃보다 위에 보이게 합니다.", "focus 포커스"],
  "z-sticky": ["고정 헤더 레이어", "앱의 고정 헤더와 툴바에 씁니다. 패키지 팝업과 Toast보다 아래입니다.", "sticky header toolbar 고정 헤더"],
  "z-dropdown": ["드롭다운 레이어", "Popover API를 지원하지 않는 브라우저에서 드롭다운 메뉴의 순서입니다.", "dropdown menu 드롭다운 메뉴", ["DropdownMenu", "Select"]],
  "z-popover": ["팝오버 레이어", "Popover API를 지원하지 않는 브라우저에서 팝오버의 순서입니다.", "popover 팝오버", ["Popover"]],
  "z-dialog": ["대화상자 레이어", "모달이 아닌 Dialog와 Drawer의 순서입니다.", "dialog drawer 대화상자", ["Dialog", "Drawer"]],
  "z-toast": ["토스트 레이어", "Toast의 순서입니다.", "toast notification 알림", ["Toast"]],
  "z-tooltip": ["툴팁 레이어", "Popover API를 지원하지 않는 브라우저에서 툴팁의 순서입니다.", "tooltip 툴팁", ["Tooltip"]],
};
const shadows: Record<string, Entry> = {
  "shadow-card-weak": ["약한 카드 그림자", "카드를 배경에서 살짝 구분할 때 사용합니다.", "card surface weak 표면", ["Card"]],
  "shadow-card-medium": ["기본 카드 그림자", "그림자형 카드의 기본 깊이입니다.", "card surface medium 표면", ["Card"]],
  "shadow-card-strong": ["강한 카드 그림자", "독립된 카드를 더 또렷하게 구분할 때 사용합니다.", "card surface strong 표면", ["Card"]],
  "shadow-popup": ["팝업 그림자", "Popover, DropdownMenu, Select처럼 기준 요소에 붙어 뜨는 팝업의 그림자입니다.", "popup dropdown 팝업", ["Popover", "DropdownMenu", "Select"]],
  "shadow-toast": ["토스트 그림자", "Toast의 그림자입니다. 팝업보다 진합니다.", "toast 토스트", ["Toast"]],
  "shadow-dialog": ["대화상자 그림자", "Dialog와 Drawer의 그림자입니다.", "dialog drawer modal 대화상자 모달", ["Dialog", "Drawer"]],
};

export const tokenTierLabels: Record<TokenTier, string> = {
  primitive: "기본값 · 단계나 단위의 원래 값",
  semantic: "의미 · 사용 목적에 따라 정한 값",
};
export const overrideScopeLabels: Record<OverrideScope, string> = {
  root: "앱 전체(:root)",
  area: "앱 전체와 일부 영역",
};
// Named by step or speed instead of by use. Type steps share their role with body and title sizes.
const primitiveRoles = new Set(["palette", "space-unit", "space-scale", "font-weight", "duration", "easing"]);
const typeStep = /^(?:font-size|line-height)-(?:base|sm|md|lg|xl|\dxl)$/;
// Roles compute from the palette, and steps from the spacing and type inputs, on the root.
const rootTopics = new Set(["space", "typography"]);

const description = (key: string, topic: string, role: string, [label, text, terms = "", components]: Entry, exampleKey = topic): TokenDescription => ({
  key, label, description: text, topic, role,
  tier: primitiveRoles.has(role) || typeStep.test(key) ? "primitive" : "semantic",
  override: rootTopics.has(topic) || role === "palette" ? "root" : "area",
  terms: `${terms} ${groupTerms(topic, role)}`.trim(),
  examples: examples[exampleKey] ?? examples[topic] ?? [],
  ...(components ? { components } : {}),
});

/** The description of a token key, or null when no rule describes it. */
export function describeToken(key: string): TokenDescription | null {
  let match: RegExpMatchArray | null;
  if (key === "color-white") return description(key, "color", "palette", ["흰색", "원시 팔레트의 흰색입니다. 화면에는 의미 색을 거쳐 씁니다.", "white 흰색 하양"]);
  if (key === "color-ink") return description(key, "color", "palette", ["잉크", "본문 텍스트의 바탕이 되는 짙은 색입니다. 화면에는 --ids-text를 거쳐 씁니다.", "ink black 검정 먹색"]);
  if ((match = key.match(/^color-([a-z]+)-(\d+)$/)) && Object.prototype.hasOwnProperty.call(hues, match[1])) {
    const hue = hues[match[1]];
    const text = match[1] === "brand"
      ? `브랜드 색 ${match[2]} 단계입니다. 기본은 블루의 같은 단계를 가리키고, 앱은 브랜드 색을 바꿀 때 이 단계들을 재정의합니다.`
      : `원시 팔레트의 ${hue.label} ${match[2]} 단계입니다. 화면에는 의미 색을 거쳐 씁니다.`;
    return description(key, "color", "palette", [`${hue.label} ${match[2]}`, text, `${hue.terms} ${match[2]}`]);
  }
  if (surfaces[key]) return description(key, "color", "surface", surfaces[key]);
  if (texts[key]) return description(key, "color", "text", texts[key]);
  if (borders[key]) return description(key, "color", "border", borders[key], "color");
  if (focuses[key]) return description(key, "color", "focus", focuses[key], "focus");
  if (controlColors[key]) return description(key, "color", "control-color", controlColors[key], "control");
  if ((match = key.match(/^(primary|secondary|info|success|warning|danger)(?:-(hover|pressed|graphic|light|lighter|lightest|dark|darkest))?$/))) {
    const group = actions[match[1]] ?? statuses[match[1]];
    const [stepLabel, stepText, stepTerms] = steps[match[2] ?? ""];
    const role = actions[match[1]] ? "action" : "feedback";
    const subject = role === "action" ? group.label : `${group.label} 상태`;
    const baseText = match[1] === "primary" ? "주요 색상의 기본 값입니다. 주요 동작 버튼, 선택 표시와 링크에 씁니다."
      : match[1] === "secondary" ? "보조 색상의 기본 값입니다. 보조 버튼과 중립 채움에 씁니다."
      : `${subject}의 ${stepText}`;
    const text = match[2] ? `${subject}의 ${stepText}` : baseText;
    return description(key, "color", role, [stepLabel ? `${group.label} ${stepLabel}` : role === "action" ? group.label : `${group.label} 색`, text, `${group.terms} ${stepTerms}`, match[2] === "graphic" ? ["Alert", "Chip", "Progress", "GaugeChart"] : group.components], role === "feedback" ? "feedback" : "color");
  }
  if (key === "space-unit") return description(key, "space", "space-unit", ["간격 기준 단위", "모든 --ids-space-* 단계가 곱하는 기준 길이입니다. 문서의 화면 조정에서 간격 비율을 바꾸면 이 값이 바뀝니다.", "unit base spacing scale"]);
  if ((match = key.match(/^space-(\d{2})$/))) {
    const step = Number(match[1]);
    const components = step === 6 ? ["Grid", "Box"] : undefined;
    const extra = step === 6 ? " Grid의 기본 간격입니다." : "";
    return description(key, "space", "space-scale", [`간격 ${step}단계`, `--ids-space-unit의 ${step}배 간격입니다.${extra}`, `step ${step} gap`, components]);
  }
  if (key === "font-family-body") return description(key, "typography", "font-family", ["본문 글꼴", "패키지 컴포넌트가 쓰는 글꼴 목록입니다. 앱은 :root에서 재정의합니다.", "font family body 본문 글꼴"]);
  if ((match = key.match(/^font-weight-(\w+)$/)) && fontWeights[match[1]]) {
    return description(key, "typography", "font-weight", [`굵기 ${fontWeights[match[1]]}`, `글자 굵기 ${match[1]} 단계입니다.`, `weight ${match[1]}`]);
  }
  if (key === "font-size-base") return description(key, "typography", "font-size", ["기준 글자 크기", "앱이 본문 크기를 바꿀 때 재정의하는 입력입니다. 본문, 제목과 캡션 크기가 이 값에서 계산됩니다.", "base input 기준 입력"]);
  if (key === "line-height-base") return description(key, "typography", "line-height", ["기준 행간", "앱이 본문 행간을 바꿀 때 재정의하는 입력입니다. 역할별 행간이 이 값에서 계산됩니다.", "base input 기준 입력"]);
  if ((match = key.match(/^(font-size|line-height)-(sm|md|lg|xl|2xl|3xl|4xl|5xl)$/))) {
    const size = match[1] === "font-size";
    return description(key, "typography", match[1], [`${size ? "글자 크기" : "행간"} ${match[2]}`,
      size ? `고정된 숫자 단계의 글자 크기 ${match[2]}입니다. 머리글과 표시용 글자에 씁니다.` : `같은 이름의 글자 크기와 짝을 이루는 행간 비율입니다.`,
      `${match[2]} scale 단계`]);
  }
  if ((match = key.match(/^(font-size|line-height)-(caption|body|title|heading|page-title|control)$/)) && typeRoles[match[2]]) {
    const [role, text] = typeRoles[match[2]];
    const size = match[1] === "font-size";
    return description(key, "typography", match[1], [`${role} ${size ? "글자 크기" : "행간"}`, text, `${match[2]} ${role}`]);
  }
  if (key === "control-radius") return description(key, "control", "control-shape", ["컨트롤 모서리", "카드와 버튼, 입력, 선택 컨트롤이 함께 쓰는 모서리 둥글기입니다.", "radius corner border-radius 둥글기", ["Button", "TextField", "Select", "Card"]]);
  if (key === "control-base-height") return description(key, "control", "control-size", ["컨트롤 기준 높이", "중간(md) 크기 컨트롤의 높이입니다. 작은(sm)·큰(lg) 크기의 높이가 이 값에서 계산됩니다.", "base height 기준 높이", ["Button", "TextField", "Select"]]);
  if (key === "control-height") return description(key, "control", "control-size", ["컨트롤 높이", "size에 따른 컨트롤의 높이입니다. 크기마다 --ids-control-base-height에서 계산하므로 앱은 그 토큰을 바꿉니다.", "height size sm md lg 높이 크기", ["Button", "TextField", "Select"]]);
  if (key === "control-padding-inline") return description(key, "control", "control-size", ["컨트롤 좌우 패딩", "size에 따른 컨트롤의 좌우 안쪽 여백입니다. 크기마다 간격 단계를 따릅니다.", "padding inline 패딩 여백 sm md lg", ["Button", "TextField", "Select"]]);
  if (shadows[key]) return description(key, "elevation", "shadow", shadows[key]);
  if (motions[key]) return description(key, "motion", key.startsWith("motion-easing") ? "easing" : "duration", motions[key]);
  if (layers[key]) return description(key, "layer", "stacking", layers[key]);
  return null;
}

/** Keys that the tables above describe one by one; the site tests keep them in tokens.json. */
export const describedKeys = [
  "color-white", "color-ink",
  ...Object.keys(surfaces), ...Object.keys(texts), ...Object.keys(borders), ...Object.keys(focuses), ...Object.keys(controlColors),
  ...Object.keys(motions), ...Object.keys(layers), ...Object.keys(shadows),
  "space-unit", "font-family-body", "font-size-base", "line-height-base", "control-radius", "control-base-height", "control-height", "control-padding-inline",
];
