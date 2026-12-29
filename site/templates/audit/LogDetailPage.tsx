import * as React from "react";
import { Button, Chip, DataGrid, DescriptionList, DescriptionListItem, Heading, Select, Skeleton, type DataGridColumn } from "@idenflu/idf-ui-react";
import { ArrowLeftIcon } from "@idenflu/idf-ui-react/icons";
import { LoadError } from "../shared/AppFrame";
import { useFocusFallback, useLoad } from "../shared/hooks";
import type { AuditApi, LogDetail } from "./api";
import { actions, targetTypes, type AuditLog, type Change } from "./data";
import { differencesBetween, kindOf, summaryOf, valueText } from "./rules";

/** 이 기록에서 바꾼 값을 보거나, 같은 대상의 다른 시점과 비교합니다. 왼쪽이 항상 더 이른 시점입니다. */
function Changes({ log, history }: LogDetail) {
  const [other, setOther] = React.useState("none");
  const base = history.find((item) => item.id === other);
  const order = (item: AuditLog) => history.findIndex(({ id }) => id === item.id);
  const [earlier, later] = base && order(base) > order(log) ? [log, base] : [base, log];
  const rows = earlier ? differencesBetween(history, earlier.id, later!.id) : log.changes;
  const columns: DataGridColumn<Change>[] = [
    { id: "label", header: "항목", accessor: (row) => row.label, card: "title", minWidth: 120, flex: 1, sortable: false },
    { id: "kind", header: "변경", accessor: kindOf, card: "aside", width: 110, sortable: false, cell: (row) => <Chip size="sm">{kindOf(row)}</Chip> },
    { id: "before", header: earlier ? `${earlier.at} 값` : "바꾸기 전", accessor: (row) => valueText(row.before), minWidth: 170, flex: 2, sortable: false, truncate: false },
    { id: "after", header: earlier ? `${later!.at} 값` : "바꾼 뒤", accessor: (row) => valueText(row.after), minWidth: 170, flex: 2, sortable: false, truncate: false },
  ];
  return (
    <section className="app-stack" aria-labelledby="aud-changes">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="aud-changes">{earlier ? "두 시점의 차이" : "필드별 변경"} {rows.length}개</Heading>
        {history.length > 1 && (
          <div className="aud-compare">
            <Select label="비교할 시점" value={other} onValueChange={setOther}
              options={[{ value: "none", label: "바로 전 (이 기록의 변경)" }, ...history.filter((item) => item.id !== log.id).map((item) => ({ value: item.id, label: `${item.at} ${item.actor}` }))]} />
          </div>
        )}
      </div>
      {earlier && <p className="app-note" role="status">{earlier.at} {earlier.actor}님이 처리한 뒤의 값과 {later!.at} {later!.actor}님이 처리한 뒤의 값을 비교합니다.</p>}
      <DataGrid key={other} label={earlier ? "두 시점의 차이" : "필드별 변경"} rows={rows} columns={columns} getRowId={(row) => row.field} getRowLabel={(row) => row.label} slots={{ toolbar: null }} pagination={false}
        cardBreakpoint={560} emptyMessage="두 시점의 값이 모두 같습니다." />
    </section>
  );
}

function Records({ title, description, logs, current, onFollow }: { title: string; description: string; logs: readonly AuditLog[]; current?: string; onFollow: (id: string) => void }) {
  const id = React.useId();
  return (
    <section aria-labelledby={id}>
      <Heading as="h2" size="sm" id={id}>{title} {logs.length}건</Heading>
      <p className="app-note">{description}</p>
      <ol className="aud-records">
        {logs.map((log) => (
          <li key={log.id} aria-current={log.id === current ? "true" : undefined}>
            <span className="app-sub">{log.at} · {log.actor}</span>
            {log.id === current ? <strong>지금 보는 기록</strong>
              : <button type="button" className="app-text-button" onClick={() => onFollow(log.id)} aria-label={current ? `${log.target.name} ${log.id} ${actions[log.action]}` : `${log.target.name} ${actions[log.action]} ${log.id}`}>{current ? log.id : log.target.name} {actions[log.action]}</button>}
            <span>{summaryOf(log)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function LogDetailPage({ api, id, canGoBack, onFollow, onBack, onList }: {
  api: AuditApi; id: string; canGoBack: boolean; onFollow: (id: string) => void; onBack: () => void; onList: () => void;
}) {
  const load = React.useCallback((signal: AbortSignal) => api.detail(id, signal), [api, id]);
  const detail = useLoad(load);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading);
  React.useEffect(() => heading.current?.focus(), []);
  const log = detail.data?.log;
  return (
    <div className="aud-page">
      <div className="app-stack">
        <div className="app-row">
          <Button size="sm" variant="outline" color="secondary" onClick={onList}><ArrowLeftIcon />목록으로</Button>
          {canGoBack && <Button size="sm" variant="ghost" color="secondary" onClick={onBack}>이전에 보던 기록으로</Button>}
        </div>
        <Heading as="h1" size="lg" ref={heading} tabIndex={-1}>{log ? `${log.target.name} ${actions[log.action]} 기록` : `${id} 기록`}</Heading>
        <p className="app-hidden" role="status">{detail.loading ? "기록을 불러오는 중입니다." : log ? `${log.at} ${log.actor}님이 ${log.changes.length}개 항목을 ${actions[log.action]}한 기록입니다.` : ""}</p>
      </div>
      {detail.loading && <Skeleton shape="rounded" height={420} />}
      {detail.failed && <LoadError target="이 기록을" onRetry={() => { detail.reload(); keepFocus(); }} />}
      {detail.data && log && (
        <div className="aud-detail">
          <div className="app-stack aud-main">
            <DescriptionList columns={3}>
              <DescriptionListItem label="대상">{targetTypes[log.target.type]} {log.target.name} ({log.target.id})</DescriptionListItem>
              <DescriptionListItem label="처리자">{log.actor}</DescriptionListItem>
              <DescriptionListItem label="처리 시각">{log.at}</DescriptionListItem>
              <DescriptionListItem label="경로">{log.source}</DescriptionListItem>
              <DescriptionListItem label="사유">{log.reason || "남긴 사유 없음"}</DescriptionListItem>
              <DescriptionListItem label="기록 번호">{log.id} · 요청 {log.request}</DescriptionListItem>
            </DescriptionList>
            <Changes {...detail.data} />
          </div>
          <div className="app-stack aud-related">
            <Records title="같은 대상의 기록" description="오래된 순서입니다." logs={detail.data.history} current={log.id} onFollow={onFollow} />
            {detail.data.together.length > 0 && <Records title="함께 바뀐 대상" description={`같은 요청 ${log.request}에서 처리했습니다.`} logs={detail.data.together} onFollow={onFollow} />}
          </div>
        </div>
      )}
    </div>
  );
}
