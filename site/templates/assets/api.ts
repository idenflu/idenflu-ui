import { dateOf, now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import {
  colleague, createAssets, createStocktake, me, prefixes, type Asset, type AssetInput, type CheckInput, type DisposeInput, type HistoryKind,
  type LendInput, type ReturnInput, type SettleInput, type Stocktake,
} from "./data";
import { checkAsset, checkDispose, checkLend, checkMismatch, checkReturn, checkSettle, differenceOf, disposeBlock, ledgerOf, lendBlock, targetsOf, type Issues } from "./rules";

export type Ledger = { assets: Asset[]; stocktake: Stocktake | null };

/** 보는 동안 다른 담당자가 먼저 처리한 자산입니다. 최신 장부를 함께 보내 화면을 바로 맞춥니다. */
export class Outdated extends Rejection {
  constructor(message: string, readonly ledger: Ledger) {
    super(message);
  }
}

/** 화면의 검사를 지나쳐도 서버가 같은 규칙을 다시 확인합니다. */
const verify = (issues: Issues) => {
  const [issue] = Object.entries(issues);
  if (issue) throw new Rejection(issue[1], issue[0]);
};

/**
 * 화면이 사용하는 요청 목록입니다. 저장한 뒤에는 최신 장부를 반환합니다. 실제 앱에서는 함수 안을 fetch 호출로 바꾸고,
 * 처리한 사람은 로그인 정보로 확인하세요.
 */
export function createAssetsApi(empty: boolean) {
  let assets: Asset[] = empty ? [] : createAssets();
  let stocktake: Stocktake | null = empty ? null : createStocktake(assets);

  const ledger = (): Ledger => ({ assets, stocktake });
  const today = () => dateOf(new Date());
  const change = (asset: Asset, next: Partial<Asset>, by: string, kind: HistoryKind, text: string, note = "") => {
    const entry = { id: `${asset.id}-${asset.history.length + 1}`, at: now(), by, kind, text, ...(note.trim() && { note: note.trim() }) };
    const changed = { ...asset, ...next, version: asset.version + 1, history: [entry, ...asset.history] };
    assets = assets.map((item) => (item.id === asset.id ? changed : item));
  };
  /** 화면이 보고 있던 자산과 같은 버전일 때만 처리합니다. */
  const current = (id: string, version: number) => {
    const asset = assets.find((item) => item.id === id);
    if (!asset) throw new Rejection("장부에 없는 자산입니다. 목록을 다시 조회해주세요.");
    if (asset.version !== version) {
      const [last] = asset.history;
      throw new Outdated(`${last.by}님이 먼저 처리했습니다. 지금 장부에는 ‘${ledgerOf(asset)}’으로 적혀 있습니다.`, structuredClone(ledger()));
    }
    return asset;
  };
  const allow = (reason: string) => { if (reason) throw new Rejection(reason); };
  const lend = (asset: Asset, input: LendInput, by: string) => {
    allow(lendBlock(asset));
    verify(checkLend(input, today()));
    change(asset, { status: "lent", holder: input.holder, dueOn: input.dueOn }, by, "lent", `${input.holder}님에게 대여 · ${input.dueOn} 반납 예정`, input.note);
  };
  const open = () => {
    if (!stocktake || stocktake.closedOn) throw new Rejection("이미 완료한 실사입니다. 목록을 다시 조회해주세요.");
    return stocktake;
  };
  const check = (id: string, result: "match" | "mismatch", input: CheckInput) => {
    const running = open(), asset = targetsOf(running, assets).find((item) => item.id === id);
    if (!asset) throw new Rejection("이번 실사 대상이 아닌 자산입니다.");
    stocktake = { ...running, checks: { ...running.checks, [id]: { result, found: input.found, note: input.note.trim(), ledger: ledgerOf(asset), at: now(), by: me } } };
  };

  return {
    ledger: (signal: AbortSignal) => respond("read", ledger, signal),

    /** 번호는 분류마다 이어서 정하고, 폐기한 자산의 번호도 다시 쓰지 않습니다. */
    register: (input: AssetInput) => respond("write", () => {
      verify(checkAsset(input, today()));
      const serial = input.serial.trim(), prefix = prefixes[input.category];
      const taken = assets.find((asset) => asset.serial.toLowerCase() === serial.toLowerCase());
      if (taken) throw new Rejection(`이미 ${taken.id}로 등록한 시리얼 번호입니다.`, "serial");
      const last = Math.max(0, ...assets.filter((asset) => asset.id.startsWith(`${prefix}-`)).map((asset) => Number(asset.id.slice(prefix.length + 1))));
      const id = `${prefix}-${String(last + 1).padStart(4, "0")}`;
      assets = [{
        ...input, id, name: input.name.trim(), serial, acquiredOn: input.acquiredOn!, status: "available", holder: null, dueOn: null, issue: null, version: 1,
        history: [{ id: `${id}-1`, at: now(), by: me, kind: "registered", text: `${input.location}에 등록` }],
      }, ...assets];
      return { id, ledger: ledger() };
    }),

    lend: (id: string, version: number, input: LendInput) => respond("write", () => {
      lend(current(id, version), input, me);
      return ledger();
    }),

    /** 파손된 채 돌아온 자산은 정리할 때까지 대여를 막습니다. */
    giveBack: (id: string, version: number, input: ReturnInput) => respond("write", () => {
      const asset = current(id, version);
      if (asset.status !== "lent") throw new Rejection("대여 중인 자산이 아닙니다.");
      verify(checkReturn(input));
      const damaged = input.condition === "damaged";
      change(asset, {
        status: "available", holder: null, dueOn: null, location: input.location,
        issue: damaged ? { found: "damaged", note: input.note.trim(), on: today() } : asset.issue,
      }, me, "returned", `${asset.holder}님이 반납 · ${input.location}${damaged ? " · 파손" : ""}`, input.note);
      return ledger();
    }),

    settle: (id: string, version: number, input: SettleInput) => respond("write", () => {
      const asset = current(id, version);
      if (!asset.issue) throw new Rejection("정리할 내용이 없는 자산입니다.");
      verify(checkSettle(input));
      change(asset, { issue: null, location: input.location }, me, "settled", `‘${differenceOf(asset.issue.found)}’ 정리 · ${input.location}`, input.note);
      return ledger();
    }),

    dispose: (id: string, version: number, input: DisposeInput) => respond("write", () => {
      const asset = current(id, version);
      allow(disposeBlock(asset));
      verify(checkDispose(input, asset));
      change(asset, { status: "disposed", holder: null, dueOn: null, issue: null }, me, "disposed", input.reason, input.note);
      return ledger();
    }),

    match: (id: string) => respond("write", () => {
      check(id, "match", { found: "", note: "" });
      return ledger();
    }),

    mismatch: (id: string, input: CheckInput) => respond("write", () => {
      verify(checkMismatch(input));
      check(id, "mismatch", input);
      return ledger();
    }),

    /** 완료할 때 다른 점을 자산에 표시하고 이력에 남깁니다. 보유자와 보관 장소는 담당자가 정리할 때 바꿉니다. */
    close: () => respond("write", () => {
      const running = open(), targets = targetsOf(running, assets), left = targets.filter((asset) => !running.checks[asset.id]);
      if (left.length) throw new Rejection(`아직 확인하지 않은 자산이 ${left.length}개 있습니다.`);
      for (const asset of targets) {
        const { result, found, note } = running.checks[asset.id];
        if (result === "match" || !found || asset.status === "disposed") continue;
        change(asset, { issue: { found, note, on: today() } }, me, "mismatch", `${running.name} · ${differenceOf(found)}`, note);
      }
      stocktake = { ...running, closedOn: today() };
      return ledger();
    }),

    start: () => respond("write", () => {
      if (stocktake && !stocktake.closedOn) throw new Rejection("진행 중인 실사를 먼저 완료해주세요.");
      const next = createStocktake(assets);
      stocktake = { ...next, id: `ST-${Number(stocktake?.id.slice(3) ?? 0) + 1}`, name: `${today()} 실사` };
      return ledger();
    }),

    /** 예제에만 있는 기능입니다. 다른 담당자가 같은 자산을 먼저 대여한 상황을 만들고 이 화면에는 알리지 않습니다. */
    lendElsewhere: (id: string) => {
      const asset = assets.find((item) => item.id === id);
      if (asset && !lendBlock(asset)) lend(asset, { holder: "최하늘", dueOn: today(), note: "" }, colleague);
    },
  };
}

export type AssetsApi = ReturnType<typeof createAssetsApi>;
