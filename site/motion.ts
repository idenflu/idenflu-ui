export const motionNames = { none: "없음", quick: "간결하게", smooth: "부드럽게" } as const;
export type Motion = keyof typeof motionNames;
