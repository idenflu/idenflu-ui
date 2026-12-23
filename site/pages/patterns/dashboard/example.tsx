import * as React from "react";
import {
  Alert, AlertDescription, AlertTitle, Box, Button, Caption, Card, CardLabel, Grid, Heading, Select, Skeleton,
  Table, TableBody, TableCell, TableContainer, TableFooter, TableHeader, TableHeaderCell, TableRow,
} from "@idenflu/idf-ui-react";

type WeekRow = { week: string; range: string; received: number; completed: number; overdue: number };
type Period = { value: string; label: string; previous: string };
type Metrics = { current: readonly WeekRow[]; previous: readonly WeekRow[] };
type Totals = { received: number; completed: number; overdue: number };
/** fail makes the example API reject this request. */
type MetricsRequest = { period: string; fail: boolean };
type Load =
  | { status: "loading" }
  | { status: "error" }
  | { status: "success"; metrics: Metrics };

// Monthly periods counted per week. Each period is compared with the month before it.
const periods: readonly Period[] = [
  { value: "2026-11", label: "2026년 11월", previous: "2026-10" },
  { value: "2026-10", label: "2026년 10월", previous: "2026-09" },
  { value: "2026-09", label: "2026년 9월", previous: "2026-08" },
  { value: "2026-08", label: "2026년 8월", previous: "2026-07" },
];
// September was counted but had no requests: every week is 0. August has no record at all.
const records: Record<string, readonly WeekRow[]> = {
  "2026-11": [
    { week: "1주", range: "11/1–11/7", received: 42, completed: 38, overdue: 3 },
    { week: "2주", range: "11/8–11/14", received: 51, completed: 44, overdue: 5 },
    { week: "3주", range: "11/15–11/21", received: 47, completed: 46, overdue: 2 },
    { week: "4주", range: "11/22–11/28", received: 58, completed: 52, overdue: 4 },
  ],
  "2026-10": [
    { week: "1주", range: "10/1–10/7", received: 36, completed: 30, overdue: 6 },
    { week: "2주", range: "10/8–10/14", received: 44, completed: 37, overdue: 7 },
    { week: "3주", range: "10/15–10/21", received: 40, completed: 36, overdue: 4 },
    { week: "4주", range: "10/22–10/28", received: 49, completed: 41, overdue: 5 },
  ],
  "2026-09": [
    { week: "1주", range: "9/1–9/7", received: 0, completed: 0, overdue: 0 },
    { week: "2주", range: "9/8–9/14", received: 0, completed: 0, overdue: 0 },
    { week: "3주", range: "9/15–9/21", received: 0, completed: 0, overdue: 0 },
    { week: "4주", range: "9/22–9/28", received: 0, completed: 0, overdue: 0 },
  ],
};
const periodOptions = periods.map(({ value, label }) => ({ value, label }));
const periodLabel = (value: string) => periods.find((period) => period.value === value)?.label ?? value;
const count = (value: number) => `${value.toLocaleString("ko-KR")}건`;

/** Stands in for the API. The same response feeds the cards, the chart and the table. */
function loadMetrics(period: Period, fail: boolean, signal: AbortSignal) {
  return new Promise<Metrics>((resolve, reject) => {
    const timer = setTimeout(() => {
      if (fail) reject(new Error("지표를 불러오지 못했습니다."));
      else resolve({ current: records[period.value] ?? [], previous: records[period.previous] ?? [] });
    }, 600);
    signal.addEventListener("abort", () => { clearTimeout(timer); reject(new Error("요청 취소")); }, { once: true });
  });
}

function sum(rows: readonly WeekRow[]): Totals {
  return rows.reduce((total, row) => ({
    received: total.received + row.received,
    completed: total.completed + row.completed,
    overdue: total.overdue + row.overdue,
  }), { received: 0, completed: 0, overdue: 0 });
}
// No requests means no rate: 0 of 0 is not 0%.
const rate = (totals: Totals) => (totals.received ? Math.round((totals.completed / totals.received) * 1000) / 10 : null);

/**
 * States the direction in words, so it does not depend on color or an arrow. better is given
 * only for indicators with a preferred direction; more requests are workload, not progress.
 */
function change(current: number | null, previous: number | null, unit: "건" | "%p", better?: "higher" | "lower") {
  if (current == null || previous == null) return "비교할 값 없음";
  const diff = Math.round((current - previous) * 10) / 10;
  if (diff === 0) return "변화 없음";
  const amount = unit === "건" ? count(Math.abs(diff)) : `${Math.abs(diff)}%p`;
  const judged = better ? ` · ${(better === "higher") === (diff > 0) ? "개선" : "악화"}` : "";
  return `${amount} ${diff > 0 ? "증가" : "감소"}${judged}`;
}

function MetricCard({ label, value, comparison }: { label: string; value: string; comparison: string }) {
  return (
    <Card>
      <Box display="grid" gap="var(--space-02)" minWidth={0}>
        <CardLabel>{label}</CardLabel>
        {/* Long values and labels wrap instead of being cut off in a narrow column. */}
        <strong style={{ fontSize: "calc(var(--font-size-base) + 10px)", lineHeight: 1.3, overflowWrap: "anywhere" }}>{value}</strong>
        <span style={{ color: "var(--text-secondary)", overflowWrap: "anywhere" }}>{comparison}</span>
      </Box>
    </Card>
  );
}

/** Weekly columns. The summary and the table below carry the same numbers in text. */
function WeeklyChart({ rows, summaryId }: { rows: readonly WeekRow[]; summaryId: string }) {
  const max = Math.max(1, ...rows.map((row) => Math.max(row.received, row.completed)));
  const bar = (value: number) => `${(value / max) * 100}%`;
  return (
    <Box display="grid" gap="var(--space-03)" minWidth={0}>
      <Box as="ul" display="flex" flexWrap="wrap" gap="var(--space-02) var(--space-04)" margin={0} padding={0} style={{ listStyle: "none" }}>
        {/* Received is an outline and completed a solid fill, so the series differ without color. */}
        <Box as="li" display="flex" alignItems="center" gap="var(--space-02)">
          <span aria-hidden="true" style={{ width: 12, height: 12, boxSizing: "border-box", border: "2px solid var(--text-muted)", borderRadius: 2 }} />접수
        </Box>
        <Box as="li" display="flex" alignItems="center" gap="var(--space-02)">
          <span aria-hidden="true" style={{ width: 12, height: 12, background: "var(--info)", borderRadius: 2 }} />처리 완료
        </Box>
      </Box>
      <div aria-hidden="true" style={{ display: "grid", gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))`, gap: "var(--space-03)" }}>
        {rows.map((row) => (
          <div key={row.week} title={`${row.week}: 접수 ${count(row.received)}, 처리 완료 ${count(row.completed)}`} style={{ display: "grid", gap: "var(--space-02)", minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 2, height: 140, borderBottom: "1px solid var(--border)" }}>
              <div style={{ width: "min(16px, 40%)", height: bar(row.received), boxSizing: "border-box", border: row.received ? "2px solid var(--text-muted)" : 0, borderBottom: 0, borderRadius: "4px 4px 0 0" }} />
              <div style={{ width: "min(16px, 40%)", height: bar(row.completed), background: "var(--info)", borderRadius: "4px 4px 0 0" }} />
            </div>
            <Caption align="center">{row.week}</Caption>
          </div>
        ))}
      </div>
      <p id={summaryId} style={{ margin: 0 }}>{chartSummary(rows)}</p>
    </Box>
  );
}

function chartSummary(rows: readonly WeekRow[]) {
  const busiest = rows.reduce((top, row) => (row.received > top.received ? row : top), rows[0]);
  const first = rows[0], last = rows[rows.length - 1];
  const trend = last.received > first.received ? "늘었습니다" : last.received < first.received ? "줄었습니다" : "같습니다";
  if (!busiest.received) return "모든 주의 접수와 처리 완료가 0건입니다.";
  return `접수는 ${first.week} ${count(first.received)}에서 ${last.week} ${count(last.received)}으로 ${trend}. 가장 많이 접수된 주는 ${busiest.week}(${count(busiest.received)})입니다.`;
}

export function DashboardDemo() {
  // Every selection and retry is a new request object, so a result can name the request it answers.
  const [request, setRequest] = React.useState<MetricsRequest>({ period: periods[0].value, fail: false });
  const [settled, setSettled] = React.useState<{ request: MetricsRequest; load: Load } | null>(null);
  const results = React.useRef<HTMLDivElement>(null);
  const retryButton = React.useRef<HTMLButtonElement>(null);
  const restoreFocus = React.useRef(false);
  const summaryId = React.useId();
  const current = periods.find((item) => item.value === request.period) ?? periods[0];
  // A result of an earlier request counts as loading from the first render of a new one,
  // so the numbers of one period never appear under the name of another.
  const load: Load = settled?.request === request ? settled.load : { status: "loading" };

  // A new request cancels the one still waiting.
  React.useEffect(() => {
    const controller = new AbortController();
    const settle = (load: Load) => { if (!controller.signal.aborted) setSettled({ request, load }); };
    loadMetrics(current, request.fail, controller.signal).then(
      (metrics) => settle({ status: "success", metrics }),
      () => settle({ status: "error" }),
    );
    return () => controller.abort();
  }, [current, request]);
  // The retry button disappears while loading. Move focus on only if it was left on the page body.
  React.useEffect(() => {
    if (load.status === "loading" || !restoreFocus.current) return;
    restoreFocus.current = false;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    (load.status === "error" ? retryButton.current : results.current)?.focus();
  }, [load.status]);

  const retry = () => {
    restoreFocus.current = true;
    setRequest({ period: request.period, fail: false });
  };

  const metrics = load.status === "success" ? load.metrics : null;
  const empty = metrics?.current.length === 0;
  const totals = metrics && !empty ? sum(metrics.current) : null;
  const previous = metrics?.previous.length ? sum(metrics.previous) : null;
  const statusText = load.status === "loading" ? `${current.label} 지표를 불러오는 중입니다.`
    : load.status === "error" ? `${current.label} 지표를 불러오지 못했습니다.`
    : empty ? `${current.label}에는 집계된 데이터가 없습니다.`
    : `${current.label} 지표를 표시합니다.`;

  return (
    <Box display="grid" gap="var(--space-05)" minWidth={0}>
      <Box display="flex" flexWrap="wrap" alignItems="end" gap="var(--space-03)">
        <Box flex="1 1 12rem" minWidth={0} maxWidth="20rem">
          <Select label="조회 기간" options={periodOptions} value={request.period}
            onValueChange={(period) => { if (period !== request.period) setRequest({ period, fail: false }); }} />
        </Box>
        <Button variant="outline" onClick={() => setRequest({ period: request.period, fail: true })}>조회 실패 재현</Button>
      </Box>
      <p style={{ margin: 0, color: "var(--text-secondary)" }}>
        매월 1일부터 28일까지 4주간 집계합니다. {periodLabel(current.previous)} 같은 기간과 비교하며 처리율은 %로 표시합니다.
      </p>
      <p role="status" style={{ margin: 0 }}>{statusText}</p>

      <div aria-busy={load.status === "loading"} style={{ display: "grid", gap: "var(--space-05)", minWidth: 0 }}>
        {load.status === "loading" && (
          <Grid container columns={{ xs: 1, sm: 2, lg: 4 }} gap="space-04">
            {[0, 1, 2, 3].map((key) => <Skeleton key={key} shape="rounded" height={112} />)}
          </Grid>
        )}

        {load.status === "error" && (
          <Alert severity="danger" role="alert" action={<Button ref={retryButton} onClick={retry}>다시 조회</Button>}>
            <AlertTitle>지표를 불러오지 못했습니다</AlertTitle>
            <AlertDescription>{current.label} 조건으로 다시 조회합니다. 이전에 표시한 수치는 다른 기간과 섞이지 않도록 지웠습니다.</AlertDescription>
          </Alert>
        )}

        {empty && (
          <Alert severity="info">
            <AlertTitle>집계된 데이터가 없습니다</AlertTitle>
            <AlertDescription>{current.label}은 집계를 시작하기 전입니다. 0건과 달리 값을 계산할 수 없으므로 다른 기간을 선택하세요.</AlertDescription>
          </Alert>
        )}

        {metrics && totals && (
          <div ref={results} role="region" tabIndex={-1} aria-label={`${current.label} 지표`} style={{ display: "grid", gap: "var(--space-05)", minWidth: 0, outlineOffset: 4 }}>
            {/* Cards reflow by the dashboard width: one, two or four per row. */}
            <Grid container columns={{ xs: 1, sm: 2, lg: 4 }} gap="space-04">
              <MetricCard label="접수" value={count(totals.received)} comparison={`${periodLabel(current.previous)} 대비 ${change(totals.received, previous?.received ?? null, "건")}`} />
              <MetricCard label="처리 완료" value={count(totals.completed)} comparison={`${periodLabel(current.previous)} 대비 ${change(totals.completed, previous?.completed ?? null, "건")}`} />
              <MetricCard label="처리율" value={rate(totals) == null ? "계산 안 함" : `${rate(totals)}%`}
                comparison={rate(totals) == null ? "접수 0건이라 처리율이 없습니다" : `${periodLabel(current.previous)} 대비 ${change(rate(totals), previous ? rate(previous) : null, "%p", "higher")}`} />
              <MetricCard label="기한 초과" value={count(totals.overdue)} comparison={`${periodLabel(current.previous)} 대비 ${change(totals.overdue, previous?.overdue ?? null, "건", "lower")}`} />
            </Grid>
            {totals.received === 0 && (
              <p style={{ margin: 0 }}>{current.label}은 집계했지만 접수된 요청이 없어 모든 값이 0건입니다.</p>
            )}

            <Box as="section" aria-labelledby={`${summaryId}-chart`} display="grid" gap="var(--space-03)" minWidth={0}>
              <Heading as="h3" size="sm" id={`${summaryId}-chart`}>주별 접수와 처리 완료</Heading>
              <WeeklyChart rows={metrics.current} summaryId={summaryId} />
            </Box>

            <TableContainer label={`${current.label} 주별 처리 현황`} aria-describedby={summaryId}>
              <Table>
                <caption style={{ textAlign: "start", paddingBottom: "var(--space-02)" }}>{current.label} 주별 처리 현황 (단위: 건)</caption>
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell scope="col">주</TableHeaderCell>
                    <TableHeaderCell scope="col" style={{ textAlign: "end" }}>접수</TableHeaderCell>
                    <TableHeaderCell scope="col" style={{ textAlign: "end" }}>처리 완료</TableHeaderCell>
                    <TableHeaderCell scope="col" style={{ textAlign: "end" }}>기한 초과</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {metrics.current.map((row) => (
                    <TableRow key={row.week}>
                      <TableHeaderCell scope="row" style={{ whiteSpace: "nowrap" }}>{row.week} <span style={{ color: "var(--text-secondary)", fontWeight: "normal" }}>{row.range}</span></TableHeaderCell>
                      <TableCell style={{ textAlign: "end" }}>{row.received}</TableCell>
                      <TableCell style={{ textAlign: "end" }}>{row.completed}</TableCell>
                      <TableCell style={{ textAlign: "end" }}>{row.overdue}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableHeaderCell scope="row">합계</TableHeaderCell>
                    <TableCell style={{ textAlign: "end" }}>{totals.received}</TableCell>
                    <TableCell style={{ textAlign: "end" }}>{totals.completed}</TableCell>
                    <TableCell style={{ textAlign: "end" }}>{totals.overdue}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </TableContainer>
          </div>
        )}
      </div>
    </Box>
  );
}
