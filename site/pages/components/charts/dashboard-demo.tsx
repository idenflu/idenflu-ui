import * as React from "react";
import {
  Alert, AlertDescription, AlertTitle, Segmented, Select,
  Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow,
} from "@idenflu/idf-ui-react";
import { channels, compare, count, countOrNone, monthOptions, monthReport, type MonthReport } from "./chart-data";
import { ColumnChart, LineChart, ProportionBar, SeriesMark, Sparkline, useWeekSelection } from "./chart-parts";
import { ChartPanel, WeekTable } from "./chart-panel";

const percentOrNone = (value: number | null) => (value === null ? "계산 안 함" : `${value}%`);

function Metrics({ report }: { report: MonthReport }) {
  const { totals, previousTotals: before, trends } = report;
  const items = [
    { key: "received", label: "접수", value: count(totals.received), change: compare(totals.received, before?.received ?? null, "건") },
    { key: "completed", label: "처리 완료", value: count(totals.completed), change: compare(totals.completed, before?.completed ?? null, "건") },
    { key: "rate", label: "처리율", value: percentOrNone(totals.rate), change: compare(totals.rate, before?.rate ?? null, "%p", "higher") },
    { key: "overdue", label: "기한 초과", value: count(totals.overdue), change: compare(totals.overdue, before?.overdue ?? null, "건", "lower") },
  ] as const;
  return (
    <ul className="chart-metrics" aria-label={`${report.month.label} 주요 지표`}>
      {items.map((item) => (
        <li key={item.key} data-metric={item.key}>
          <span className="chart-metric-label">{item.label}</span>
          <strong>{item.value}</strong>
          <span className="chart-metric-change">
            전월 대비 {item.change.text}{item.change.judged && <> · <b data-judged={item.change.judged}>{item.change.judged}</b></>}
          </span>
          <Sparkline area label={`${item.label} 최근 8주 추이`} values={trends[item.key]} />
        </li>
      ))}
    </ul>
  );
}

function WeeklyPanel({ report, hintId }: { report: MonthReport; hintId: string }) {
  const title = "주별 접수와 처리 완료";
  const selection = useWeekSelection(report.weeks);
  const received = report.rows.map((row) => row.received), completed = report.rows.map((row) => row.completed);
  return (
    <ChartPanel
      title={title}
      meta={`${report.month.label} · 건`}
      icon="chart-bar"
      chart={
        <ColumnChart
          label={title}
          weeks={report.weeks}
          series={[
            { key: "received", label: "접수", look: "outline", values: received },
            { key: "completed", label: "처리 완료", look: "solid", values: completed },
          ]}
          selection={selection}
          describedBy={hintId}
        />
      }
      table={
        <WeekTable
          label={title}
          weeks={report.weeks}
          chosenIndex={selection.chosenIndex}
          columns={[
            { label: "접수", cells: received.map(countOrNone) },
            { label: "처리 완료", cells: completed.map(countOrNone) },
            { label: "처리율", cells: report.rows.map((row) => percentOrNone(row.rate)) },
          ]}
        />
      }
    />
  );
}

function ChannelPanel({ report, emphasized, hintId }: { report: MonthReport; emphasized?: string; hintId: string }) {
  const title = "채널별 접수 추이";
  const selection = useWeekSelection(report.recentWeeks);
  const [previous, latest] = report.trends.received.slice(-2);
  return (
    <ChartPanel
      title={title}
      meta={`${report.month.short}까지 최근 8주 · 건`}
      icon="chart-line"
      chart={
        <LineChart
          label={title}
          weeks={report.recentWeeks}
          series={report.channels}
          emphasized={emphasized}
          summary={`${report.recentWeeks[report.recentWeeks.length - 1].label} 합계 ${countOrNone(latest)} · 전주 대비 ${compare(latest, previous, "건").text}`}
          selection={selection}
          describedBy={hintId}
        />
      }
      table={
        <WeekTable
          label={title}
          weeks={report.recentWeeks}
          chosenIndex={selection.chosenIndex}
          columns={report.channels.map((channel) => ({ label: channel.label, cells: channel.values.map(countOrNone) }))}
        />
      }
    />
  );
}

function SharePanel({ report, emphasized }: { report: MonthReport; emphasized?: string }) {
  const title = "채널별 접수 비중";
  return (
    <section className="chart-panel chart-panel-wide" aria-label={title}>
      <header className="chart-panel-header">
        <div>
          <h3>{title}</h3>
          <p>{report.month.label} 접수 기준</p>
        </div>
        <p className="chart-total">전체 <b>{count(report.totals.received)}</b></p>
      </header>
      <ProportionBar label={`${report.month.label} ${title}`} items={report.channels} />
      <TableContainer label={`${title} 표`}>
        <Table size="sm" className="chart-table">
          <caption className="sr-only">{report.month.label} {title}</caption>
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">채널</TableHeaderCell>
              <TableHeaderCell scope="col" className="chart-wide-only">{report.previous.short} 접수</TableHeaderCell>
              <TableHeaderCell scope="col">{report.month.short} 접수</TableHeaderCell>
              <TableHeaderCell scope="col">비중</TableHeaderCell>
              <TableHeaderCell scope="col">최근 8주</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {report.channels.map((channel) => (
              <TableRow key={channel.key} data-channel={channel.key} data-selected={channel.key === emphasized || undefined} aria-current={channel.key === emphasized || undefined}>
                <TableHeaderCell scope="row"><span className="chart-key"><SeriesMark slot={channel.slot} />{channel.label}</span></TableHeaderCell>
                <TableCell className="chart-wide-only">{countOrNone(channel.previousTotal)}</TableCell>
                <TableCell><b>{count(channel.total)}</b></TableCell>
                <TableCell>{channel.share === null ? "계산 안 함" : `${Math.round(channel.share * 100)}%`}</TableCell>
                {/* No fill here: the name and the numbers of the row come first. */}
                <TableCell><Sparkline label={`${channel.label} 최근 8주 접수`} values={channel.values} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </section>
  );
}

const everyChannel = "all";
export type ChartPalette = "candidate" | "tokens";

export function ChartDashboardDemo({ palette, onPaletteChange }: {
  palette: ChartPalette;
  onPaletteChange: (palette: ChartPalette) => void;
}) {
  const [month, setMonth] = React.useState(monthOptions[0].value);
  const [focus, setFocus] = React.useState<string>(everyChannel);
  const hintId = React.useId();
  const report = monthReport(month);
  const label = monthOptions.find((option) => option.value === month)?.label;
  const emphasized = focus === everyChannel ? undefined : focus;
  return (
    <div className="chart-preview" data-chart-palette={palette}>
      <div className="chart-controls">
        <Select className="chart-select" label="조회 월" options={monthOptions} value={month} onValueChange={setMonth} />
        <Select
          className="chart-select"
          label="강조할 채널"
          options={[{ value: everyChannel, label: "전체 비교" }, ...channels.map(({ key, label }) => ({ value: key, label }))]}
          value={focus}
          onValueChange={setFocus}
        />
        <div className="chart-control">
          <span aria-hidden="true">채널 색상</span>
          <Segmented
            label="채널 색상"
            value={palette}
            onValueChange={(value) => onPaletteChange(value === "candidate" ? "candidate" : "tokens")}
            options={[{ value: "tokens", label: "기존 토큰" }, { value: "candidate", label: "4색 후보" }]}
          />
        </div>
      </div>
      <p role="status" className="chart-note">{report ? `${label} 접수 및 처리 현황 · 예시 데이터` : `${label}에는 집계된 데이터가 없습니다.`}</p>
      {report ? (
        <>
          <div className="chart-board">
            <Metrics report={report} />
            <div className="chart-panels">
              <WeeklyPanel report={report} hintId={hintId} />
              <ChannelPanel report={report} emphasized={emphasized} hintId={hintId} />
            </div>
            <SharePanel report={report} emphasized={emphasized} />
          </div>
          <p id={hintId} className="chart-note">
            차트를 누르거나 포커스한 뒤 방향키로 주를 고릅니다. 같은 주를 다시 누르거나 Esc를 누르면 해제됩니다. 작은 추이선은 지표마다 눈금이 달라 높이를 서로 비교할 수 없습니다.
          </p>
        </>
      ) : (
        <Alert severity="info">
          <AlertTitle>집계된 데이터가 없습니다</AlertTitle>
          <AlertDescription>{label}은 집계를 시작하기 전입니다. 접수가 0건인 9월과 달리 차트와 수치를 표시하지 않습니다.</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
