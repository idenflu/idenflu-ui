import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { contracts as sampleContracts, currentUser, type Contract, type ContractValues } from "./data";
import { check, sameValues, valuesOf } from "./rules";

/** 편집을 시작한 뒤 다른 사용자가 먼저 저장했습니다. latest는 서버에 있는 최신 계약입니다. */
export class VersionConflict extends Error {
  constructor(readonly latest: Contract) {
    super("다른 사용자가 먼저 저장했습니다.");
  }
}

/**
 * 저장할 계약입니다. key는 화면이 편집을 시작할 때 정합니다. 처음 저장한 응답을 받지 못해 id 없이 다시
 * 보내도 같은 초안을 찾습니다. version은 화면이 마지막으로 받은 버전입니다.
 */
export type SaveTarget = { key: string; id: string | null; version: number | null };
export type SaveResult = { contracts: Contract[]; saved: Contract };

export function createContractsApi(empty: boolean) {
  let contracts: Contract[] = empty ? [] : structuredClone(sampleContracts);
  let sequence = 19, edits = 0;
  const created = new Map<string, string>();

  const save = ({ key, id: requested, version }: SaveTarget, values: ContractValues, status: Contract["status"]): SaveResult => {
    const id = requested ?? created.get(key);
    const current = contracts.find((contract) => contract.id === id);
    if (id && !current) throw new Rejection("삭제된 계약입니다. 목록으로 돌아가 새로 작성하세요.");
    if (current) {
      // 응답만 받지 못한 요청이 다시 왔습니다. 버전을 올리지 않습니다.
      if (current.status === status && current.updatedBy === currentUser && sameValues(valuesOf(current), values)) return { contracts, saved: current };
      if (current.version !== (version ?? 1)) throw new VersionConflict(structuredClone(current));
      if (current.status === "registered" && status === "draft") throw new Rejection("이미 등록한 계약입니다. 계약 메뉴에서 열어 수정하세요.");
    }
    const saved: Contract = {
      ...structuredClone(values), id: id ?? `C-2026-${String((sequence += 1)).padStart(3, "0")}`, status, updatedAt: now(), updatedBy: currentUser,
      version: (current?.version ?? 0) + 1,
    };
    created.set(key, saved.id);
    contracts = [saved, ...contracts.filter((contract) => contract.id !== saved.id)];
    return { contracts, saved };
  };

  return {
    list: (signal: AbortSignal) => respond("read", () => contracts, signal),

    /** 초안은 빠진 값이 있어도 저장합니다. */
    saveDraft: (target: SaveTarget, values: ContractValues) => respond("write", () => save(target, values, "draft")),

    /** 새 계약을 등록하거나 등록한 계약을 수정합니다. 화면의 검사를 지나쳐도 서버가 다시 확인합니다. */
    register: (target: SaveTarget, values: ContractValues) => respond("write", () => {
      const id = target.id ?? created.get(target.key);
      if (contracts.some((item) => item.id !== id && item.status === "registered" && item.partner === values.partner && item.title === values.title))
        throw new Rejection("같은 거래처에 이미 있는 계약 이름입니다.", "title");
      if (check(values).length) throw new Rejection("빠지거나 잘못된 값이 있습니다. 입력을 다시 확인하세요.");
      return save(target, values, "registered");
    }),

    removeDraft: (id: string) => respond("write", () => {
      contracts = contracts.filter((contract) => contract.id !== id || contract.status !== "draft");
      return contracts;
    }),

    /** 다른 사용자가 같은 계약을 먼저 저장한 상황을 만듭니다. 충돌을 확인하는 예제이므로 실제 앱에서는 지웁니다. */
    editAsOther: (id: string) => {
      edits += 1;
      contracts = contracts.map((contract) => (contract.id === id ? {
        ...contract, title: `${contract.title.replace(/ \(검토 \d+차\)$/, "") || "이름 없는 계약"} (검토 ${edits}차)`, memo: `${edits}차 검토: 거래처와 종료일을 다시 정했습니다.`,
        endsOn: edits % 2 ? "2027-11-30" : "2027-12-31", version: contract.version + 1, updatedAt: now(), updatedBy: "박하은",
      } : contract));
    },
  };
}

export type ContractsApi = ReturnType<typeof createContractsApi>;
