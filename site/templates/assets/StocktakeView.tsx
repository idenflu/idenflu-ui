import * as React from "react";
import { Alert, Button, Chip, EmptyState, Heading, Progress, Segmented, TextField, useToast } from "@idenflu/idf-ui-react";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useLast } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { AssetsApi, Ledger } from "./api";
import type { Asset } from "./data";
import { MismatchDialog } from "./Dialogs";
import { differenceOf, ledgerOf, targetsOf } from "./rules";

const filters = [{ value: "todo", label: "확인 전" }, { value: "mismatch", label: "불일치" }, { value: "all", label: "전체" }] as const;
type Filter = (typeof filters)[number]["value"];

/** 장부와 실제 자산을 하나씩 비교합니다. 일치는 바로 기록하고, 다르면 무엇이 왜 다른지 적습니다. */
export function StocktakeView({ api, ledger, onSaved }: { api: AssetsApi; ledger: Ledger; onSaved: (ledger: Ledger) => void }) {
  const toast = useToast();
  const { stocktake, assets } = ledger;
  const heading = React.useRef<HTMLHeadingElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const [filter, setFilter] = React.useState<Filter>(stocktake?.closedOn ? "mismatch" : "todo");
  const [query, setQuery] = React.useState("");
  const [pending, setPending] = React.useState<string | null>(null);
  const [failure, setFailure] = React.useState<{ id: string; message: string } | null>(null);
  const [recording, setRecording] = React.useState<string | null>(null);
  const [closing, setClosing] = React.useState(false);
  const recorded = useLast(recording);
  // 확인한 행은 '확인 전' 목록에서 빠지므로 그 자리에 온 다음 자산의 버튼으로 이어 갑니다.
  const [next, setNext] = React.useState<{ index: number } | null>(null);
  React.useEffect(() => {
    if (!next || recording !== null || closing) return;
    const rows = list.current?.querySelectorAll<HTMLElement>("li [data-match]");
    (next.index >= 0 && rows?.[Math.min(next.index, rows.length - 1)] || heading.current)?.focus();
    setNext(null);
  }, [next, recording, closing]);

  if (!stocktake) return <EmptyState titleAs="h2" title="시작한 실사가 없습니다" description="자산을 등록한 뒤 실사를 시작할 수 있습니다." />;
  const { checks, closedOn } = stocktake;
  const targets = targetsOf(stocktake, assets), done = targets.filter((asset) => checks[asset.id]);
  const mismatched = targets.filter((asset) => checks[asset.id]?.result === "mismatch");
  const word = query.trim().toLowerCase();
  const rows = (filter === "all" ? targets : filter === "mismatch" ? mismatched : targets.filter((asset) => !checks[asset.id]))
    .filter((asset) => `${asset.id} ${asset.name}`.toLowerCase().includes(word));
  const recordedAsset = assets.find((asset) => asset.id === recorded);
  /** 행이 그대로 남는 목록에서는 포커스를 옮기지 않습니다. */
  const advance = (id: string) => { if (filter === "todo") setNext({ index: rows.findIndex((asset) => asset.id === id) }); };
  const match = async (asset: Asset) => {
    setPending(asset.id);
    setFailure(null);
    try {
      const saved = await api.match(asset.id);
      advance(asset.id);
      onSaved(saved);
    } catch (error) {
      setFailure({ id: asset.id, message: messageOf(error) });
    } finally {
      setPending(null);
    }
  };
  const start = async () => {
    setPending("start");
    setFailure(null);
    try {
      onSaved(await api.start());
      setFilter("todo");
      setNext({ index: -1 });
    } catch (error) {
      setFailure({ id: "", message: messageOf(error) });
    } finally {
      setPending(null);
    }
  };
  const finish = () => {
    if (done.length === targets.length) return setClosing(true);
    setFailure({ id: "", message: `아직 확인하지 않은 자산이 ${targets.length - done.length}개 있습니다. 모두 확인한 뒤 완료해주세요.` });
    setFilter("todo");
    setQuery("");
  };

  return (
    <section className="app-stack" aria-labelledby="ast-check-title">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="ast-check-title" ref={heading} tabIndex={-1}>{stocktake.name}{closedOn && " 결과"}</Heading>
        {closedOn
          ? <Button size="sm" variant="outline" color="secondary" loading={pending === "start"} onClick={() => void start()}>새 실사 시작</Button>
          : <Button size="sm" onClick={finish}>실사 완료</Button>}
      </div>
      <div className="ast-progress">
        <p>{targets.length}개 중 {done.length}개 확인 · 불일치 {mismatched.length}개</p>
        <Progress aria-label="실사 진행" value={done.length} max={targets.length || 1} />
      </div>
      {closedOn && (
        <Alert severity={mismatched.length ? "warning" : "success"}>
          {mismatched.length ? `${closedOn}에 완료했습니다. 불일치 ${mismatched.length}개를 자산 목록의 ‘확인 필요’에서 정리하세요.` : `${closedOn}에 완료했습니다. 장부와 다른 자산이 없습니다.`}
        </Alert>
      )}
      {failure?.id === "" && <Alert severity="danger" role="alert">{failure.message}</Alert>}
      <div className="app-section-head ast-find-row">
        <TextField label="자산 번호나 이름으로 찾기" className="ast-find" size="sm" type="search" autoComplete="off" value={query} onChange={(event) => setQuery(event.target.value)} />
        <Segmented label="실사 결과" size="sm" value={filter} options={filters.map((item) => ({ ...item }))} onValueChange={(value) => setFilter(value as Filter)} />
      </div>
      {rows.length === 0 ? (
        <EmptyState titleAs="p" title={word ? "찾는 자산이 없습니다" : filter === "todo" ? "모든 자산을 확인했습니다" : "장부와 다른 자산이 없습니다"}
          description={word ? "번호나 이름을 다시 확인하세요." : filter === "todo" && !closedOn ? "‘실사 완료’를 누르면 결과를 장부에 남깁니다." : undefined} />
      ) : (
        <ul className="ast-checks" ref={list}>
          {rows.map((asset) => {
            const check = checks[asset.id];
            return (
              <li key={asset.id}>
                <div className="ast-check-main">
                  <strong>{asset.name}</strong>
                  <span className="app-sub">{asset.id} · 장부: {check?.ledger ?? ledgerOf(asset)}</span>
                  {check?.result === "mismatch" && <p className="ast-difference">{differenceOf(check.found)} · {check.note}</p>}
                  {failure?.id === asset.id && <Alert severity="danger" role="alert">{failure.message} 확인 결과는 저장되지 않았습니다.</Alert>}
                </div>
                {check && <Chip size="sm" color={check.result === "match" ? "success" : "warning"}>{check.result === "match" ? "일치" : "불일치"}</Chip>}
                {!closedOn && (
                  <div className="app-row">
                    {check?.result !== "match" && <Button data-match="" size="sm" variant="outline" color="secondary" loading={pending === asset.id} disabled={pending !== null && pending !== asset.id} aria-label={`${asset.id} 일치`} onClick={() => void match(asset)}>일치</Button>}
                    <Button size="sm" variant="ghost" color="secondary" disabled={pending !== null} aria-label={`${asset.id} 불일치 기록${check?.result === "mismatch" ? " 수정" : ""}`} onClick={() => setRecording(asset.id)}>{check?.result === "mismatch" ? "기록 수정" : "불일치 기록"}</Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {recordedAsset && (
        <MismatchDialog asset={recordedAsset} check={checks[recordedAsset.id]} open={recording !== null} onClose={() => setRecording(null)}
          onSubmit={async (input) => {
            const saved = await api.mismatch(recordedAsset.id, input);
            advance(recordedAsset.id);
            onSaved(saved);
            setRecording(null);
            toast.show({ severity: "success", message: `${recordedAsset.id} 불일치를 기록했습니다.` });
          }} />
      )}
      <ConfirmAction open={closing} onClose={() => setClosing(false)} title="실사를 완료할까요?" confirmLabel="실사 완료"
        onConfirm={async () => {
          const saved = await api.close();
          onSaved(saved);
          setFilter("mismatch");
          setQuery("");
          setNext({ index: -1 });
        }}>
        확인한 결과를 더 고칠 수 없습니다. 불일치 {mismatched.length}개는 ‘확인 필요’로 표시하고, 정리할 때까지 새로 대여할 수 없게 합니다.
      </ConfirmAction>
    </section>
  );
}
