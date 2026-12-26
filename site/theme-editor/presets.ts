import { defaultThemeSettings, type ThemeSettings } from "./settings";

/**
 * Starting points named for the screens they suit. Every preset but the package default meets all
 * state checks in both themes; theme-editor-states.test.mjs keeps it that way.
 */
export type ThemePreset = Readonly<{ id: string; title: string; description: string; settings: ThemeSettings }>;

export const themePresets: readonly ThemePreset[] = [
  {
    id: "default",
    title: "패키지 기본",
    description: "styles.css의 브랜드 색과 모서리, 간격입니다. 바꾼 값을 비교하는 기준으로 씁니다.",
    settings: defaultThemeSettings,
  },
  {
    id: "dense",
    title: "조밀한 운영 화면",
    description: "표와 필터를 한 화면에 많이 보여줄 때 씁니다. 무채색에 가까운 강조색이라 상태 색이 먼저 보입니다.",
    settings: { name: "operations", light: "#3d4a5c", dark: "#b4c1d3", radius: 2, density: "compact" },
  },
  {
    id: "service",
    title: "여유 있는 신청 화면",
    description: "입력 항목이 적고 손으로 누르는 화면에 씁니다. 컨트롤이 높고 모서리가 둥급니다.",
    settings: { name: "service", light: "#176545", dark: "#88e6bd", radius: 6, density: "comfortable" },
  },
  {
    id: "contrast",
    title: "대비가 큰 현장 화면",
    description: "밝은 곳에서 보거나 글자를 또렷하게 해야 할 때 씁니다. 페이지 배경 위 강조 글자가 7:1을 넘습니다.",
    settings: { name: "field-work", light: "#003e82", dark: "#b3d4ff", radius: 2, density: "comfortable" },
  },
  {
    id: "admin",
    title: "업무 앱을 구분하는 보라",
    description: "기본 파랑을 쓰는 다른 앱과 나란히 쓸 때 구분하기 쉽습니다. 높이와 간격은 기본값입니다.",
    settings: { name: "admin", light: "#6b2f8f", dark: "#d9b3f2", radius: 4, density: "default" },
  },
];
