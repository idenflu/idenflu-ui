import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { contracts as sampleContracts, type Contract, type ContractValues } from "./data";
import { check } from "./rules";

export function createContractsApi(empty: boolean) {
  let contracts: Contract[] = empty ? [] : structuredClone(sampleContracts);
  let sequence = 19;
  const save = (id: string | null, values: ContractValues, status: Contract["status"]) => {
    const saved: Contract = { ...structuredClone(values), id: id ?? `C-2026-${String((sequence += 1)).padStart(3, "0")}`, status, updatedAt: now() };
    contracts = [saved, ...contracts.filter((contract) => contract.id !== saved.id)];
    return { contracts, id: saved.id };
  };

  return {
    list: (signal: AbortSignal) => respond("read", () => contracts, signal),

    /** 초안은 빠진 값이 있어도 저장합니다. */
    saveDraft: (id: string | null, values: ContractValues) => respond("write", () => save(id, values, "draft")),

    /** 새 계약을 등록하거나 등록한 계약을 수정합니다. 화면의 검사를 지나쳐도 서버가 다시 확인합니다. */
    register: (id: string | null, values: ContractValues) => respond("write", () => {
      if (contracts.some((item) => item.id !== id && item.status === "registered" && item.partner === values.partner && item.title === values.title))
        throw new Rejection("같은 거래처에 이미 있는 계약 이름입니다.", "title");
      if (check(values).length) throw new Rejection("빠지거나 잘못된 값이 있습니다. 입력을 다시 확인하세요.");
      return save(id, values, "registered");
    }),

    removeDraft: (id: string) => respond("write", () => {
      contracts = contracts.filter((contract) => contract.id !== id || contract.status !== "draft");
      return contracts;
    }),
  };
}

export type ContractsApi = ReturnType<typeof createContractsApi>;
