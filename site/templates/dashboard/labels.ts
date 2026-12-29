import { branches, type Task } from "./data";

export const taskKinds: Record<Task["kind"], string> = { refund: "환불", discount: "할인", schedule: "영업시간" };
export const branchName = (id: string) => branches.find((branch) => branch.id === id)?.name ?? id;

const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
/** 2026-12-25를 2026.12.25로 적습니다. weekday를 켜면 요일을 붙입니다. */
export const dateLabel = (date: string, weekday = false) =>
  `${date.replace(/-/g, ".")}${weekday ? ` (${weekdays[new Date(`${date}T00:00:00Z`).getUTCDay()]})` : ""}`;
