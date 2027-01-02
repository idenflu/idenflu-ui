import * as React from "react";
import {
  Button, Chip, CircleProgress, DataGrid, Dialog, DialogActions, DialogContent, DialogTitle, Heading, Segmented, Select, Skeleton, useToast, type DataGridColumn,
} from "@idenflu/idf-ui-react";
import { CheckIcon, KeyboardArrowRightIcon } from "@idenflu/idf-ui-react/icons";
import { LoadError, PageHead, useEnhancedLayout } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { number, won } from "../shared/format";
import { useFocusFallback, useLoad, useMedia } from "../shared/hooks";
import type { SettlementApi } from "./api";
import { partners, periods, type PartnerId } from "./data";
import { MatchDrawer } from "./MatchDrawer";
import { gap, matchesOf, results, stateOf, sum, totalsOf, type Book, type Match, type Result } from "./rules";

type Show = "all" | "open" | Result;
export type Conditions = { period: string; partner: PartnerId | "all"; show: Show };
const shows = [["all", "전체"], ["open", "미해결"], ...Object.entries(results).map(([value, { label }]) => [value, label])] as [Show, string][];
const filterBy = (matches: readonly Match[], show: Show) =>
  matches.filter((match) => show === "all" || (show === "open" ? match.residual !== 0 : match.result === show));

function Summary({ matches, onOpen }: { matches: readonly Match[]; onOpen: () => void }) {
  const enhanced = useEnhancedLayout();
  const totals = totalsOf(matches);
  const cells = [
    ["원장 합계", won(totals.ledger), `${matches.filter((match) => match.ledger).length}건`],
    ["입금 합계", won(totals.deposit), `${matches.reduce((count, match) => count + match.deposits.length, 0)}건`],
    ["차액", won(totals.difference), "원장 − 입금"],
    ["조정 합계", won(totals.adjusted), "취소한 조정 제외"],
  ];
  if (enhanced) {
    const complete = matches.length - totals.open;
    return (
      <section className="ledger-totals pane" aria-label="정산 합계">
        <div className="closing-stat">
          <CircleProgress className="progress-ring" label="대사 진행률" color="primary" value={complete} max={matches.length} />
          <div><span className="dim">대사 진행률</span><strong>{complete}<small> / {matches.length}건</small></strong></div>
        </div>
        <dl className="ledger-flow">
          {cells.map(([label, value, note]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd><dd className="dim">{note}</dd></div>
          ))}
        </dl>
        <div className="unsettled">
          <div><span>잔여 차액</span><strong>{won(totals.residual)}</strong></div>
          {totals.open
            ? <button className="unresolved" onClick={onOpen} type="button">미해결 {totals.open}건<KeyboardArrowRightIcon /></button>
            : <span className="resolved">{matches.length ? "모두 해결" : "거래 없음"}</span>}
        </div>
      </section>
    );
  }
  cells.push(
    ["잔여 차액", won(totals.residual), "차액 − 조정"],
    ["미해결", `${totals.open}건`, `전체 ${matches.length}건 중`],
  );
  return (
    <section className="app-stack" aria-labelledby="stl-summary">
      <Heading as="h2" size="sm" id="stl-summary">정산 합계</Heading>
      <dl className="stl-totals app-surface">
        {cells.map(([label, value, note]) => <div key={label}><dt>{label}<span className="app-sub">{note}</span></dt><dd className="app-number">{value}</dd></div>)}
      </dl>
    </section>
  );
}

/** 미해결 거래가 남아 있으면 이유와 대상을, 모두 확인했으면 마감할 금액을 보여 줍니다. */
function CloseDialogs({ book, matches, open, onClose, onOpenMatch, onConfirm }: {
  book: Book; matches: readonly Match[]; open: boolean; onClose: () => void; onOpenMatch: (reference: string) => void; onConfirm: () => Promise<void>;
}) {
  const remaining = filterBy(matches, "open");
  const totals = totalsOf(matches);
  const { label } = book.period;
  return (
    <>
      <Dialog open={open && remaining.length > 0} size={520} onOpenChange={(next) => { if (!next) onClose(); }}>
        <DialogTitle>{label}은 아직 마감할 수 없습니다</DialogTitle>
        <DialogContent>
          <div className="app-stack">
            <p>미해결 거래 {remaining.length}건의 차액을 조정한 뒤 마감하세요. 거래처를 골라 보고 있어도 모든 거래처를 함께 확인합니다.</p>
            <ul className="stl-targets">
              {remaining.map((match) => (
                <li key={match.reference}>
                  <span>
                    <button type="button" className="app-text-button" onClick={() => onOpenMatch(match.reference)}>{match.reference}</button>
                    <span className="app-sub">{partners[match.partner]} · {results[match.result].label}</span>
                  </span>
                  <span className="app-number">{gap(match.residual)}</span>
                </li>
              ))}
            </ul>
          </div>
        </DialogContent>
        <DialogActions><Button variant="outline" color="secondary" onClick={onClose}>닫기</Button></DialogActions>
      </Dialog>
      <ConfirmAction open={open && !remaining.length} onClose={onClose} title={`${label}을 마감할까요?`} confirmLabel="마감" onConfirm={onConfirm}>
        <p>모든 거래처의 거래 {matches.length}건을 함께 마감합니다. 마감한 뒤에는 조정을 더하거나 취소할 수 없습니다.</p>
        <dl className="stl-calc">
          <div><dt>원장 합계</dt><dd className="app-number">{won(totals.ledger)}</dd></div>
          <div><dt>입금 합계</dt><dd className="app-number">{won(totals.deposit)}</dd></div>
          <div><dt>조정 합계</dt><dd className="app-number">{won(totals.adjusted)}</dd></div>
          <div><dt>잔여 차액</dt><dd className="app-number">{won(totals.residual)}</dd></div>
        </dl>
      </ConfirmAction>
    </>
  );
}

export function Reconcile({ api, conditions, onConditionsChange }: {
  api: SettlementApi; conditions: Conditions; onConditionsChange: React.Dispatch<React.SetStateAction<Conditions>>;
}) {
  const toast = useToast();
  const enhanced = useEnhancedLayout();
  const wide = useMedia("(min-width: 1080px)");
  const { period, partner, show } = conditions;
  const load = React.useCallback((signal: AbortSignal) => api.book(period, signal), [api, period]);
  const book = useLoad(load);
  const [opened, setOpened] = React.useState<string | null>(null);
  const [closing, setClosing] = React.useState(false);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading, closing || opened !== null);

  const matches = React.useMemo(() => (book.data ? matchesOf(book.data) : []), [book.data]);
  const own = partner === "all" ? matches : matches.filter((match) => match.partner === partner);
  const rows = filterBy(own, show);
  const totals = totalsOf(rows);
  // 마감은 거래처 조건과 관계없이 기간 전체로 판단합니다.
  const { open: remaining } = totalsOf(matches);
  const label = periods.find((item) => item.id === period)!.label;
  const change = (next: Partial<Conditions>) => onConditionsChange((current) => ({ ...current, ...next }));
  const counts = shows.map(([value, name]) => ({ value, name, count: filterBy(own, value).length }));
  const showOptions = counts.map(({ value, name, count }) => ({ value, label: `${name} ${count}` }));

  const columns: DataGridColumn<Match>[] = [
    {
      id: "reference", header: "거래번호", accessor: (row) => row.reference, searchAccessor: (row) => `${row.reference} ${partners[row.partner]}`, card: "title", minWidth: 150, flex: 1,
      cell: (row) => (
        <span>
          <button type="button" className="app-text-button" onClick={() => setOpened(row.reference)}>{row.reference}</button>
          <span className="app-sub">{partners[row.partner]} · {row.date}</span>
        </span>
      ),
    },
    { id: "result", header: "대사 결과", accessor: (row) => results[row.result].label, minWidth: 110, flex: 1 },
    {
      id: "ledger", header: "원장 금액", accessor: (row) => row.ledger?.amount ?? null, align: "end", minWidth: 120, flex: 1,
      cell: (row) => (row.ledger ? won(row.ledger.amount) : "원장 없음"),
    },
    {
      id: "deposit", header: "입금 금액", accessor: (row) => (row.deposits.length ? sum(row.deposits) : null), align: "end", minWidth: 130, flex: 1,
      cell: (row) => (row.deposits.length ? <span>{won(sum(row.deposits))}{row.deposits.length > 1 && <span className="app-sub">{row.deposits.length}건 합계</span>}</span> : "입금 없음"),
    },
    { id: "difference", header: "차액", accessor: (row) => row.difference, align: "end", minWidth: 130, flex: 1, cell: (row) => gap(row.difference) },
    {
      id: "residual", header: "잔여 차액", accessor: (row) => row.residual, align: "end", minWidth: 130, flex: 1,
      cell: (row) => enhanced ? <span className={row.residual ? "gap-value" : "zero-gap"}>{gap(row.residual)}</span> : gap(row.residual),
    },
    {
      id: "state", header: "상태", accessor: stateOf, card: "aside", width: 116,
      cell: (row) => enhanced
        ? <span className={row.residual ? "unresolved" : "resolved"}>{!row.residual && <CheckIcon />}{stateOf(row)}</span>
        : <Chip size="sm" color={row.residual ? "warning" : "success"}>{stateOf(row)}</Chip>,
    },
  ];

  return (
    <>
      <div className="stl-head">
        <PageHead title="매출 대사" description="원장과 입금 내역을 거래번호로 맞춰 보고, 차액을 모두 확인한 뒤 마감합니다.">
          {book.data?.closing
            ? <span className="app-note">{book.data.closing.at} {book.data.closing.by} 마감</span>
            : (
              // 거래처를 고르면 아래 합계의 건수와 달라지므로 전체 건수임을 적습니다.
              <Button disabled={!book.data || !matches.length} onClick={() => setClosing(true)}>
                {remaining ? `${partner === "all" ? "" : "전체 "}미해결 ${remaining}건 확인` : "기간 마감"}
              </Button>
            )}
        </PageHead>
        <div className="stl-conditions" role="group" aria-label="조회 조건">
          <Select hideLabel={enhanced} label="기간" options={periods.map(({ id, label: name }) => ({ value: id, label: name }))} value={period} onValueChange={(next) => change({ period: next })} />
          <Select hideLabel={enhanced} label="거래처" options={[{ value: "all", label: "전체 거래처" }, ...Object.entries(partners).map(([value, name]) => ({ value, label: name }))]} value={partner}
            onValueChange={(next) => change({ partner: next as Conditions["partner"] })} />
        </div>
      </div>
      {book.loading && <><Skeleton shape="rounded" height={120} /><Skeleton shape="rounded" height={420} /></>}
      {book.failed && <LoadError target={`${label} 정산 내역을`} onRetry={book.reload} />}
      {book.data && (
        <>
          <Summary matches={own} onOpen={() => {
            change({ show: "open" });
            heading.current?.focus();
          }} />
          <section className={enhanced ? "ledger pane" : "app-stack"} aria-labelledby="stl-title">
            <div className="app-section-head">
              <Heading as="h2" size="sm" id="stl-title" ref={heading} tabIndex={-1}>
                {enhanced ? "거래 내역" : <>{shows.find(([value]) => value === show)![1]} 거래 {rows.length}건</>}
              </Heading>
              {enhanced && wide ? (
                <div className="result-filter" role="group" aria-label="대사 결과">
                  {counts.map(({ value, name, count }) => (
                    <button key={value} type="button" aria-pressed={show === value} onClick={() => change({ show: value })}>
                      {name} <span>{count}</span>
                    </button>
                  ))}
                </div>
              ) : wide
                ? <Segmented label="대사 결과" size="sm" options={showOptions} value={show} onValueChange={(next) => change({ show: next as Show })} />
                : <div className="stl-show"><Select label="대사 결과" hideLabel options={showOptions} value={show} onValueChange={(next) => change({ show: next as Show })} /></div>}
            </div>
            {/* 결과로 거른 목록도 원장과 입금을 따로 더해, 위의 전체 합계와 맞춰 볼 수 있게 합니다. */}
            <p className={enhanced && show === "all" ? "app-hidden" : "app-note app-number"} role="status">
              원장 {won(totals.ledger)} − 입금 {won(totals.deposit)} − 조정 {won(totals.adjusted)} = 잔여 차액 {won(totals.residual)} · 미해결 {number(totals.open)}건
            </p>
            <DataGrid key={`${period}-${partner}-${show}`} className={enhanced ? "entry-grid" : "app-surface"}
              hideLabel={enhanced} toolbarSize={enhanced ? "sm" : undefined}
              classNames={enhanced ? { row: "entry-row", cell: "entry-cell", headerCell: "entry-th" } : undefined}
              label="거래별 대사 결과" rows={rows} columns={columns} getRowId={(row) => row.reference} getRowLabel={(row) => row.reference}
              searchLabel="거래번호나 거래처 검색" defaultPageSize={10} pageSizeOptions={[10, 20, 50]} cardBreakpoint={720} showDensityToggle={false}
              exportable exportFileName={`대사-${period}`} emptyMessage={matches.length ? "이 조건에 맞는 거래가 없습니다." : "이 기간의 원장과 입금 내역이 없습니다."} />
          </section>
          <CloseDialogs book={book.data} matches={matches} open={closing} onClose={() => setClosing(false)}
            onOpenMatch={(reference) => { setClosing(false); setOpened(reference); }}
            onConfirm={async () => {
              book.replace(await api.close(period));
              toast.show({ severity: "success", message: `${label}을 마감했습니다.` });
              keepFocus();
            }} />
          <MatchDrawer api={api} book={book.data} matches={matches} reference={opened} onClose={() => { setOpened(null); keepFocus(); }} onChange={book.replace} />
        </>
      )}
    </>
  );
}
