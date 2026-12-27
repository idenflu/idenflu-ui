// Package defaults that the foundation pages read besides tokens.json. Each value names the
// package CSS that declares it; site/tests/foundation-values.test.mjs compares them with that
// CSS, so changing a package value fails the check until these documents follow.
// The file has no imports so the Node check can load it directly.

export type ControlSize = "sm" | "md" | "lg";

/**
 * .idsControl[data-size] in shared.css: the height is --ids-control-base-height plus the offset,
 * and the inline padding reads a space token.
 */
export const controlSizes: readonly {
  size: ControlSize;
  name: string;
  heightOffset: number;
  paddingToken: string;
}[] = [
  { size: "sm", name: "Small", heightOffset: -4, paddingToken: "--ids-space-02" },
  { size: "md", name: "Medium", heightOffset: 0, paddingToken: "--ids-space-03" },
  { size: "lg", name: "Large", heightOffset: 4, paddingToken: "--ids-space-04" },
];

/** A standalone SVG icon defaults to 16px. */
export const iconSize = 16;

/** .idsSelection-root[data-size] in selection.css: the Switch track and its thumb. */
export const switchSizes: Readonly<Record<ControlSize, { width: number; height: number; thumb: number }>> = {
  sm: { width: 28, height: 16, thumb: 12 },
  md: { width: 36, height: 20, thumb: 16 },
  lg: { width: 44, height: 24, thumb: 20 },
};

/**
 * Private field boundary defaults in shared.css. Apps override them with --ids-field-border and
 * --ids-field-border-hover; the palette step names resolve through tokens.json.
 */
export const fieldBorderSteps = {
  light: { base: "--ids-color-neutral-450", onSurface: "--ids-color-neutral-500", hover: "--ids-color-neutral-600" },
  dark: { base: "--ids-color-neutral-550", onSurface: "--ids-color-neutral-550", hover: "--ids-color-neutral-400" },
} as const;

/** Layer, motion and shadow purposes, the same text as docs/reference/react-components.md. */
export const scaleUses: Readonly<Record<string, string>> = {
  "--ids-z-focus": "겹친 이웃 위의 포커스 표시",
  "--ids-z-sticky": "앱의 고정 헤더·툴바",
  "--ids-z-dropdown": "Select·DropdownMenu·날짜 팝업",
  "--ids-z-popover": "Popover",
  "--ids-z-dialog": "모달이 아닌 Dialog·Drawer",
  "--ids-z-toast": "Toast",
  "--ids-z-tooltip": "Tooltip",
  "--ids-motion-fast": "호버·포커스·선택 상태 전환, Dialog·Drawer 닫기",
  "--ids-motion-normal": "Dialog·Drawer 열기, 진행률 변화",
  "--ids-motion-slow": "넓은 영역의 이동",
  "--ids-motion-easing": "상태 전환 곡선",
  "--ids-motion-easing-out": "열기·닫기·값 변화 곡선",
  "--ids-shadow-card-weak": "카드 · 약하게",
  "--ids-shadow-card-medium": "카드 · 기본",
  "--ids-shadow-card-strong": "카드 · 강하게",
  "--ids-shadow-popup": "Select·Popover·DropdownMenu·날짜 팝업",
  "--ids-shadow-toast": "Toast",
  "--ids-shadow-dialog": "Dialog·Drawer",
};

/** Suggested uses for space steps. Steps without an entry are listed without a suggestion. */
export const spaceUses: Readonly<Record<string, string>> = {
  "--ids-space-01": "아이콘과 글자처럼 붙어 보여야 하는 요소 사이",
  "--ids-space-02": "같은 그룹의 컨트롤 사이, sm 컨트롤의 좌우 패딩, 라벨과 입력 사이",
  "--ids-space-03": "md 컨트롤의 좌우 패딩, 목록 항목 사이",
  "--ids-space-04": "lg 컨트롤의 좌우 패딩, 같은 그룹의 필드 사이",
  "--ids-space-05": "예시·패널의 안쪽 여백",
  "--ids-space-06": "Grid의 기본 간격, Card의 안쪽 여백",
  "--ids-space-08": "필드 그룹이나 카드 묶음 사이",
  "--ids-space-12": "페이지 안 큰 섹션 사이",
};
