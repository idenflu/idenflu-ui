import { differences, type Asset, type AssetInput, type AssetStatus, type CheckInput, type Difference, type DisposeInput, type HistoryKind, type LendInput, type ReturnInput, type SettleInput, type Stocktake } from "./data";

export type Issues = Record<string, string>;

export const statuses: Record<AssetStatus, { label: string; color: "success" | "info" | "neutral" }> = {
  available: { label: "대여 가능", color: "success" },
  lent: { label: "대여 중", color: "info" },
  disposed: { label: "폐기", color: "neutral" },
};
export const historyKinds: Record<HistoryKind, { label: string; color: "neutral" | "info" | "success" | "warning" | "danger" }> = {
  registered: { label: "등록", color: "neutral" },
  lent: { label: "대여", color: "info" },
  returned: { label: "반납", color: "success" },
  mismatch: { label: "실사 불일치", color: "warning" },
  settled: { label: "장부 정리", color: "success" },
  disposed: { label: "폐기", color: "danger" },
};
export const differenceOf = (value: Difference | "") => differences.find((item) => item.value === value)?.label ?? "";
export const nameOf = (asset: Asset) => `${asset.id} ${asset.name}`;

/** 장부에 적힌 보유자나 보관 장소입니다. 실사에서 실제 모습과 비교합니다. */
export function ledgerOf(asset: Asset) {
  if (asset.status === "disposed") return "폐기";
  return asset.status === "lent" ? `${asset.holder} 사용 중` : `${asset.location} 보관`;
}

/** 반납 예정일을 넘긴 날수입니다. 예정일 당일까지는 0입니다. */
export function overdueDays(asset: Asset, today: string) {
  if (asset.status !== "lent" || !asset.dueOn || asset.dueOn >= today) return 0;
  return Math.round((Date.parse(today) - Date.parse(asset.dueOn)) / 86400000);
}

/** 대여할 수 없는 이유입니다. 없으면 빈 문자열입니다. */
export function lendBlock(asset: Asset) {
  if (asset.status === "disposed") return "폐기한 자산은 대여할 수 없습니다.";
  if (asset.status === "lent") return `${asset.holder}님이 사용 중입니다. 반납한 뒤 대여해주세요.`;
  return asset.issue ? "실사에서 장부와 다른 점이 확인되었습니다. 내용을 정리한 뒤 대여해주세요." : "";
}

/** 대여 중인 자산은 돌려받은 뒤 폐기합니다. 실사에서 찾지 못한 자산만 분실로 바로 폐기할 수 있습니다. */
export function disposeBlock(asset: Asset) {
  if (asset.status === "disposed") return "이미 폐기한 자산입니다.";
  return asset.status === "lent" && asset.issue?.found !== "missing" ? "대여 중인 자산은 반납한 뒤 폐기할 수 있습니다." : "";
}

/** 실사를 시작한 뒤 폐기한 자산은 확인하지 않아도 됩니다. */
export const targetsOf = (stocktake: Stocktake, assets: Asset[]) =>
  stocktake.targets.flatMap((id) => assets.find((asset) => asset.id === id) ?? []).filter((asset) => asset.status !== "disposed" || stocktake.checks[asset.id]);

export function checkAsset(input: AssetInput, today: string): Issues {
  const issues: Issues = {};
  if (!input.name.trim()) issues.name = "자산 이름을 입력해주세요.";
  if (!input.category) issues.category = "분류를 골라주세요.";
  if (!input.serial.trim()) issues.serial = "시리얼 번호를 입력해주세요.";
  if (!input.location) issues.location = "보관 장소를 골라주세요.";
  if (!input.acquiredOn) issues.acquiredOn = "취득일을 입력해주세요.";
  else if (input.acquiredOn > today) issues.acquiredOn = "오늘까지의 날짜를 입력해주세요.";
  return issues;
}
export function checkLend(input: LendInput, today: string): Issues {
  const issues: Issues = {};
  if (!input.holder) issues.holder = "사용할 사람을 골라주세요.";
  if (!input.dueOn) issues.dueOn = "반납 예정일을 입력해주세요.";
  else if (input.dueOn < today) issues.dueOn = "오늘이나 이후 날짜를 입력해주세요.";
  return issues;
}
export function checkReturn(input: ReturnInput): Issues {
  const issues: Issues = {};
  if (!input.location) issues.location = "보관 장소를 골라주세요.";
  if (input.condition === "damaged" && !input.note.trim()) issues.note = "파손된 부위와 상태를 적어주세요.";
  return issues;
}
export function checkMismatch(input: CheckInput): Issues {
  const issues: Issues = {};
  if (!input.found) issues.found = "장부와 다른 점을 골라주세요.";
  if (!input.note.trim()) issues.note = "확인한 내용과 사유를 적어주세요.";
  return issues;
}
export function checkSettle(input: SettleInput): Issues {
  const issues: Issues = {};
  if (!input.location) issues.location = "보관 장소를 골라주세요.";
  if (!input.note.trim()) issues.note = "어떻게 정리했는지 적어주세요.";
  return issues;
}
export function checkDispose(input: DisposeInput, asset: Asset): Issues {
  const issues: Issues = {};
  if (!input.reason) issues.reason = "폐기 사유를 골라주세요.";
  else if (input.reason === "분실" && asset.issue?.found !== "missing") issues.reason = "분실은 실사에서 찾지 못한 자산에만 고를 수 있습니다.";
  if (!input.note.trim()) issues.note = "처리 방법과 확인한 내용을 적어주세요.";
  return issues;
}
