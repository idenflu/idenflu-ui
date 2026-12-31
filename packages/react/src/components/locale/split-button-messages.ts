import type { SplitButtonMessages } from "./messages";

export const koMessages: SplitButtonMessages = {
  menu: (label) => `${label} 추가 작업`,
  menuUnnamed: "추가 작업",
};

export const enMessages: SplitButtonMessages = {
  menu: (label) => `More actions for ${label}`,
  menuUnnamed: "More actions",
};
