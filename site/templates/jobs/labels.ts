import type { Job, JobStatus } from "./api";
import { jobKinds, type Customer, type ItemState } from "./data";

export const statuses: Record<JobStatus, { label: string; color: "info" | "success" | "warning" | "neutral" }> = {
  queued: { label: "대기", color: "neutral" },
  running: { label: "처리 중", color: "info" },
  done: { label: "완료", color: "success" },
  failed: { label: "실패 있음", color: "warning" },
  cancelled: { label: "취소", color: "neutral" },
};
export const itemColors: Record<ItemState, "success" | "danger" | "neutral"> = {
  waiting: "neutral", done: "success", failed: "danger", cancelled: "neutral",
};
export const titleOf = (job: Job) => jobKinds[job.kind];
export const isActive = (job: Job) => job.status === "queued" || job.status === "running";
export const countOf = (job: Job, state: ItemState) => job.items.filter((item) => item.state === state).length;
export const customerOf = (customers: readonly Customer[], id: string) => customers.find((customer) => customer.id === id)!;
