import type { ColorPickerMessages } from "./messages";

export const koMessages: ColorPickerMessages = {
  open: (label) => `${label} 색상 목록 열기`,
  openUnnamed: "색상 목록 열기",
  popup: (label) => `${label} 색상 선택`,
  popupUnnamed: "색상 선택",
  selected: "선택한 색",
  none: "선택 안 함",
  palette: "추천 색",
  recent: "최근 사용 색",
  opacity: "불투명도",
  invalid: (alpha) =>
    alpha
      ? "#RGB, #RRGGBB, #RGBA, #RRGGBBAA 중 하나의 형식으로 입력해주세요."
      : "#RGB 또는 #RRGGBB 형식으로 입력해주세요.",
  required: "색상을 입력해주세요.",
};

export const enMessages: ColorPickerMessages = {
  open: (label) => `Open colors for ${label}`,
  openUnnamed: "Open colors",
  popup: (label) => `Choose ${label}`,
  popupUnnamed: "Choose color",
  selected: "Selected color",
  none: "None",
  palette: "Suggested colors",
  recent: "Recent colors",
  opacity: "Opacity",
  invalid: (alpha) =>
    alpha ? "Enter a color as #RGB, #RRGGBB, #RGBA or #RRGGBBAA." : "Enter a color as #RGB or #RRGGBB.",
  required: "Enter a color.",
};
