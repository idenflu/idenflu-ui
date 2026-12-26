import { branches, type Task } from "./data";

export const taskKinds: Record<Task["kind"], string> = { refund: "환불", discount: "할인", schedule: "영업시간" };
export const branchName = (id: string) => branches.find((branch) => branch.id === id)?.name ?? id;
