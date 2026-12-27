import { now } from "../shared/format";
import { respond } from "../shared/server";
import { assets as sampleAssets, departments, type Asset, type Issue } from "./data";
import { checkValues, type ImportRow } from "./rules";

/** 서버에 보내는 행입니다. 원본 파일은 보내지 않습니다. */
export type Candidate = Pick<ImportRow, "key" | "line" | "values">;
/** 거절한 행의 번호와 이유입니다. */
export type Rejected = Record<number, Issue[]>;

export function createAssetsApi(empty: boolean) {
  let assets: Asset[] = empty ? [] : structuredClone(sampleAssets);
  const handled = new Set<string>();
  /** 화면의 검사를 지나쳐도 서버가 형식과 중복을 다시 확인합니다. */
  const inspect = (rows: readonly Candidate[]) => {
    const taken = new Set(assets.map((asset) => asset.assetNo));
    const rejected: Rejected = {};
    for (const { line, values } of rows) {
      const issues = checkValues(values, departments);
      if (taken.has(values.assetNo)) issues.push({ field: "assetNo", message: "이미 등록된 자산번호입니다." });
      if (issues.length) rejected[line] = issues;
      else taken.add(values.assetNo);
    }
    return rejected;
  };

  return {
    load: (signal: AbortSignal) => respond("read", () => ({ assets, departments }), signal),
    check: (rows: readonly Candidate[]) => respond("write", () => inspect(rows)),

    /** 문제가 없는 행만 등록합니다. 응답을 받지 못해 같은 행을 다시 보내도 한 번만 등록합니다. */
    register: (rows: readonly Candidate[]) => respond("write", () => {
      const fresh = rows.filter((row) => !handled.has(row.key));
      const rejected = inspect(fresh);
      const saved = fresh.filter((row) => !rejected[row.line]);
      for (const row of saved) handled.add(row.key);
      assets = [...saved.map(({ values }) => ({ ...values, registeredAt: now() })), ...assets];
      return { assets, rejected };
    }),
  };
}

export type AssetsApi = ReturnType<typeof createAssetsApi>;
