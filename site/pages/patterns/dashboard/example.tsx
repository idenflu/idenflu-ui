import * as React from "react";
import {
  Alert, AlertDescription, AlertTitle, BarChart, Box, Button, Caption, Grid, Heading, Select, Skeleton,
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
/** Names the counted days once for all metrics. No comparison is promised without earlier records. */
function periodNote(period: Period, comparable: boolean) {
  const [year, month] = period.value.split("-");
  const [previousYear, previousMonth] = period.previous.split("-");
  const before = `${previousYear === year ? "" : `${previousYear}년 `}${Number(previousMonth)}월`;
  return `${year}년 ${Number(month)}월 1일–28일 · ${comparable ? `${before} 같은 기간 대비` : `${before} 집계가 없어 비교하지 않음`}`;
}
const count = (value: number) => `${value.toLocaleString("ko-KR")}건`;

/** Stands in for the API. The same response feeds the metrics, the chart and the table. */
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
// Overdue requests call for action from this share of the received ones. Set it to your own standard.
const overdueLimit = 0.05;
const overdueNeedsAction = ({ received, overdue }: Totals) => overdue > 0 && overdue >= received * overdueLimit;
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

// One, two or four metrics per line by the width of the dashboard, not of the window.
const metricColumns = { xs: 1, sm: 2, md: 4 };
const metricBreakpoints = { "--ids-grid-breakpoint-sm": "15rem", "--ids-grid-breakpoint-md": "42rem" } as React.CSSProperties;

/**
 * Metrics in one band. Every item draws a line before itself, and the band clips the line
 * and the padding of the first item in each row, whatever the number of columns is.
 */
function MetricBand({ children }: { children: React.ReactNode }) {
  return (
    <Box minWidth={0} overflow="hidden" paddingBlock="var(--ids-space-04)"
      style={{ borderBlock: "1px solid var(--ids-border)" }}>
      <Grid container role="list" aria-label="핵심 지표" columns={metricColumns} rowGap="space-05" columnGap={0}
        style={{ ...metricBreakpoints, marginInlineStart: "calc(-1px - var(--ids-space-04))" }}>
        {children}
      </Grid>
    </Box>
  );
}

/** warning is written next to the label, so the state does not depend on color. */
function Metric({ label, value, comparison, warning }: { label: string; value: string; comparison: string; warning?: string }) {
  return (
    <Box role="listitem" display="grid" gap="var(--ids-space-01)" minWidth={0} paddingInline="var(--ids-space-04)"
      style={{ alignContent: "start", borderInlineStart: "1px solid var(--ids-border-subtle)", overflowWrap: "anywhere" }}>
      <span style={{ color: "var(--ids-text-secondary)", fontWeight: "var(--ids-font-weight-medium)" }}>
        {label}{warning && <span style={{ color: "var(--ids-text-danger)" }}> · {warning}</span>}
      </span>
      {/* Long values and labels wrap instead of being cut off in a narrow column. */}
      <strong style={{
        color: warning ? "var(--ids-text-danger)" : undefined, fontSize: "var(--ids-font-size-page-title)",
        lineHeight: "var(--ids-line-height-page-title)", fontWeight: "var(--ids-font-weight-semibold)", fontVariantNumeric: "tabular-nums",
      }}>{value}</strong>
      <Caption>{comparison}</Caption>
    </Box>
  );
}

const totalStyle: React.CSSProperties = {
  // Collapsed borders keep the wider line, so the total stays apart from the last week.
  borderTop: "2px solid var(--ids-border-strong)", fontWeight: "var(--ids-font-weight-semibold)",
};
const totalNumberStyle: React.CSSProperties = { ...totalStyle, textAlign: "end" };
// Read by screen readers only.
const spokenStyle: React.CSSProperties = {
  position: "absolute", width: 1, height: 1, margin: 0, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap",
};

/** The reading of the chart in words. The table below carries every number. */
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
    <Box display="grid" gap="var(--ids-space-04)" minWidth={0}>
      <Box display="flex" flexWrap="wrap" alignItems="end" gap="var(--ids-space-03)">
        <Box flex="1 1 12rem" minWidth={0} maxWidth="20rem">
          <Select label="조회 기간" options={periodOptions} value={request.period}
            onValueChange={(period) => { if (period !== request.period) setRequest({ period, fail: false }); }} />
        </Box>
        <Button variant="ghost" color="secondary" onClick={() => setRequest({ period: request.period, fail: true })}>조회 실패 재현</Button>
      </Box>
      {/* Visible while loading. Afterwards the result itself, or its alert, names the period. */}
      <p role="status" style={load.status === "loading" ? { margin: 0, color: "var(--ids-text-secondary)" } : spokenStyle}>{statusText}</p>

      <div aria-busy={load.status === "loading"} style={{ display: "grid", gap: "var(--ids-space-05)", minWidth: 0 }}>
        {load.status === "loading" && (
          <Grid container columns={metricColumns} gap="space-04" style={metricBreakpoints}>
            {[0, 1, 2, 3].map((key) => <Skeleton key={key} shape="rounded" height={96} />)}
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
          <div ref={results} role="region" tabIndex={-1} aria-label={`${current.label} 지표`} style={{ display: "grid", gap: "var(--ids-space-05)", minWidth: 0, outlineOffset: 4 }}>
            <Box display="grid" gap="var(--ids-space-03)" minWidth={0}>
              {/* Part of the result, so it never describes figures that are loading or failed. */}
              <Caption as="p">{periodNote(current, previous != null)}</Caption>
              <MetricBand>
                <Metric label="접수" value={count(totals.received)} comparison={change(totals.received, previous?.received ?? null, "건")} />
                <Metric label="처리 완료" value={count(totals.completed)} comparison={change(totals.completed, previous?.completed ?? null, "건")} />
                <Metric label="처리율" value={rate(totals) == null ? "계산 안 함" : `${rate(totals)}%`}
                  comparison={rate(totals) == null ? "접수 0건이라 처리율이 없습니다" : change(rate(totals), previous ? rate(previous) : null, "%p", "higher")} />
                <Metric label="기한 초과" value={count(totals.overdue)} warning={overdueNeedsAction(totals) ? "조치 필요" : undefined}
                  comparison={change(totals.overdue, previous?.overdue ?? null, "건", "lower")} />
              </MetricBand>
            </Box>
            {totals.received === 0 && (
              <p style={{ margin: 0 }}>{current.label}은 집계했지만 접수된 요청이 없어 모든 값이 0건입니다.</p>
            )}

            <Box as="section" aria-labelledby={`${summaryId}-chart`} display="grid" gap="var(--ids-space-03)" minWidth={0}>
              <Heading as="h3" size="sm" id={`${summaryId}-chart`}>주별 접수와 처리 완료</Heading>
              {/* Date ranges are unique across periods, so a chosen week never carries over. */}
              <BarChart
                label="주별 접수와 처리 완료"
                aria-describedby={summaryId}
                data={metrics.current}
                categoryKey="range"
                formatCategory={(row) => row.week}
                formatCategoryDetail={(row) => row.range}
                formatValue={count}
                series={[
                  { key: "received", label: "접수", tone: "muted" },
                  { key: "completed", label: "처리 완료" },
                ]}
                // Numbers get an edge in the color behind the chart: here the page, not a card.
                style={{ "--ids-chart-surface": "var(--ids-canvas)" } as React.CSSProperties}
              />
              <p id={summaryId} style={{ margin: 0 }}>{chartSummary(metrics.current)}</p>
            </Box>

            <TableContainer label={`${current.label} 주별 처리 현황`} aria-describedby={summaryId}>
              <Table>
                <caption style={{ textAlign: "start", paddingBottom: "var(--ids-space-02)" }}>{current.label} 주별 처리 현황 (단위: 건)</caption>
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
                      <TableHeaderCell scope="row" style={{ whiteSpace: "nowrap" }}>{row.week} <span style={{ color: "var(--ids-text-secondary)", fontWeight: "normal" }}>{row.range}</span></TableHeaderCell>
                      <TableCell style={{ textAlign: "end" }}>{row.received}</TableCell>
                      <TableCell style={{ textAlign: "end" }}>{row.completed}</TableCell>
                      <TableCell style={{ textAlign: "end" }}>{row.overdue}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableHeaderCell scope="row" style={totalStyle}>합계</TableHeaderCell>
                    <TableCell style={totalNumberStyle}>{totals.received}</TableCell>
                    <TableCell style={totalNumberStyle}>{totals.completed}</TableCell>
                    <TableCell style={totalNumberStyle}>{totals.overdue}</TableCell>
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
