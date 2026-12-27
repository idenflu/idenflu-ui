import type { ActionInput, CheckItem, Finding, Inspection, InspectionInput, Result, Results, Status } from "./data";

export type Issues = Record<string, string>;
export const photoLimit = { count: 3, bytes: 5 * 1024 * 1024, accept: "image/jpeg,image/png,image/webp" };

/** 상태를 색만으로 구분하지 않도록 문구와 함께 정합니다. */
export const statuses: Record<Status, { label: string; color: "neutral" | "info" | "warning" | "danger" | "success" }> = {
  ready: { label: "검사 대기", color: "neutral" },
  inspecting: { label: "검사 중", color: "info" },
  action: { label: "시정 조치 중", color: "danger" },
  recheck: { label: "재검사 대기", color: "warning" },
  passed: { label: "합격", color: "success" },
};
export const inspectable = ({ status }: Inspection) => status === "ready" || status === "inspecting" || status === "recheck";
export const titleOf = ({ product, lot }: Pick<Inspection, "product" | "lot">) => `${product} ${lot}`;
export const roundName = (round: number) => (round === 1 ? "1차 검사" : `${round}차 재검사`);
export const itemOf = (inspection: Inspection, id: string) => inspection.items.find((item) => item.id === id)!;

/** 시정 조치나 재검사의 대상이 되는, 마지막으로 완료한 검사의 부적합입니다. */
export function openFindings({ status, round, findings }: Inspection): Finding[] {
  if (status === "action") return findings.filter((finding) => finding.round === round);
  if (status === "recheck") return findings.filter((finding) => finding.round === round - 1);
  return [];
}
/** 재검사에서는 부적합이었던 항목만 다시 판정합니다. */
export const targetsOf = (inspection: Inspection): CheckItem[] => (inspection.status === "recheck"
  ? openFindings(inspection).map((finding) => itemOf(inspection, finding.itemId)) : inspection.items);

/** 검사를 완료하는 데 필요한 조건입니다. 화면 순서대로 확인하며 키는 '항목.입력'입니다. */
export function checkResults(items: CheckItem[], results: Results): Issues {
  const issues: Issues = {};
  for (const { id } of items) {
    const { verdict, reason, photos }: Result = results[id];
    if (!verdict) issues[`${id}.verdict`] = "판정을 골라주세요.";
    if (verdict !== "fail") continue;
    if (!reason) issues[`${id}.reason`] = "불량 사유를 골라주세요.";
    if (!photos.length) issues[`${id}.photos`] = "불량 부위가 보이는 사진을 추가해주세요.";
  }
  return issues;
}

export function checkAction(input: ActionInput, today: string): Issues {
  const issues: Issues = {};
  if (!input.cause.trim()) issues.cause = "원인을 입력해주세요.";
  if (!input.content.trim()) issues.content = "조치 내용을 입력해주세요.";
  if (!input.owner) issues.owner = "조치한 사람을 골라주세요.";
  if (!input.doneOn) issues.doneOn = "조치일을 입력해주세요.";
  else if (input.doneOn > today) issues.doneOn = "오늘까지의 날짜를 입력해주세요.";
  return issues;
}

export function checkInspection(input: InspectionInput): Issues {
  const issues: Issues = {};
  if (!input.product) issues.product = "제품을 골라주세요.";
  if (!input.lot.trim()) issues.lot = "로트 번호를 입력해주세요.";
  if (!input.inspector) issues.inspector = "검사자를 골라주세요.";
  if (!input.plannedOn) issues.plannedOn = "검사 예정일을 입력해주세요.";
  return issues;
}
