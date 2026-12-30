export const surfaceNames = { flat: "평면형", outline: "테두리형", shadow: "그림자형" };
export const strengthNames = { weak: "약하게", medium: "기본", strong: "강하게" };

export type SurfaceStyle = keyof typeof surfaceNames;
export type SurfaceSettings = {
  surfaceStyle?: SurfaceStyle;
  shadowStrength?: keyof typeof strengthNames;
};

export function surfaceText({ surfaceStyle = "outline", shadowStrength = "medium" }: SurfaceSettings) {
  return surfaceNames[surfaceStyle] + (surfaceStyle === "shadow" ? ` · ${strengthNames[shadowStrength]}` : "");
}
