import * as React from "react";
import {
  Alert, AlertDescription, AlertTitle, BarChart, ChartMarker, LineChart, ProportionBar, Select, Sparkline,
  Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow,
} from "@idenflu/idf-ui-react";
import { ChartBarIcon, ChartLineIcon } from "@idenflu/idf-ui-react/icons";
import { channels, compare, count, countOrNone, monthOptions, monthReport, type MonthReport, type WeekRow } from "./chart-data";
import { ChartPanel, WeekTable, useChosenWeek } from "./chart-panel";

type ChannelKey = (typeof channels)[number]["key"];
const channelColors = { web: "series-1", phone: "series-2", mail: "series-3", visit: "series-4" } as const;
const percentOrNone = (value: number | null) => (value === null ? "계산 안 함" : `${value}%`);

function Metrics({ report }: { report: MonthReport }) {
  const { totals, previousTotals: before } = report;
  const period = `최근 ${report.recent.length}주`;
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
          <div className="chart-metric-history">
            <span aria-hidden="true">{period}</span>
            {/* Counts fill from zero, so the height keeps their ratio. A rate stays close to 100%, so only its line is drawn. */}
            <Sparkline
              className="chart-metric-trend"
              label={`${item.label} ${period} 추이`}
              data={report.recent.map((week) => week[item.key])}
              area={item.key !== "rate"}
              height={40}
              formatValue={item.key === "rate" ? percentOrNone : count}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

const weekLabels = {
  formatCategory: (week: WeekRow) => week.label,
  formatValue: count,
};

function WeeklyPanel({ report, hintId }: { report: MonthReport; hintId: string }) {
  const title = "주별 접수와 처리 완료";
  // Compare the same week of each month, but never carry a selection over to a new date.
  const [chosen, setChosen] = useChosenWeek(report.rows);
  return (
    <ChartPanel
      title={title}
      meta={`${report.month.label} · 건`}
      icon={<ChartBarIcon size={16} />}
      chart={
        <BarChart
          {...weekLabels}
          label={title}
          data={report.rows}
          categoryKey="weekOfMonth"
          formatCategoryDetail={(week) => week.range}
          series={[
            { key: "received", label: "접수", tone: "muted" },
            { key: "completed", label: "처리 완료" },
          ]}
          value={report.rows.find((row) => row.id === chosen)?.weekOfMonth ?? null}
          onValueChange={(week) => setChosen(report.rows.find((row) => row.weekOfMonth === week)?.id ?? null)}
          aria-describedby={hintId}
        />
      }
      table={
        <WeekTable
          label={title}
          weeks={report.rows}
          chosen={chosen}
          columns={[
            { label: "접수", cell: (week) => countOrNone(week.received) },
            { label: "처리 완료", cell: (week) => countOrNone(week.completed) },
            { label: "처리율", cell: (week) => percentOrNone(week.rate) },
          ]}
        />
      }
    />
  );
}

function ChannelPanel({ report, emphasized, hintId }: { report: MonthReport; emphasized?: ChannelKey; hintId: string }) {
  const title = "채널별 접수 추이";
  const [chosen, setChosen] = useChosenWeek(report.recent);
  const [previous, latest] = report.recent.slice(-2);
  return (
    <ChartPanel
      title={title}
      meta={`${report.month.short}까지 최근 8주 · 건`}
      icon={<ChartLineIcon size={16} />}
      chart={
        <LineChart
          {...weekLabels}
          label={title}
          data={report.recent}
          categoryKey="id"
          formatCategoryTick={(week) => week.tick}
          series={report.channels}
          emphasizedKey={emphasized}
          summary={`${latest.label} 합계 ${countOrNone(latest.received)} · 전주 대비 ${compare(latest.received, previous.received, "건").text}`}
          value={chosen}
          onValueChange={setChosen}
          aria-describedby={hintId}
        />
      }
      table={
        <WeekTable
          label={title}
          weeks={report.recent}
          chosen={chosen}
          columns={channels.map(({ key, label }) => ({ label, cell: (week: WeekRow) => countOrNone(week[key]) }))}
        />
      }
    />
  );
}

function SharePanel({ report, emphasized }: { report: MonthReport; emphasized?: ChannelKey }) {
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
      <ProportionBar
        label={`${report.month.label} ${title}`}
        items={report.channels.map(({ key, label, marker, total }) => ({ id: key, label, marker, value: total }))}
        formatValue={count}
      />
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
                <TableHeaderCell scope="row"><span className="chart-key"><ChartMarker marker={channel.marker} />{channel.label}</span></TableHeaderCell>
                <TableCell className="chart-wide-only">{countOrNone(channel.previousTotal)}</TableCell>
                <TableCell><b>{count(channel.total)}</b></TableCell>
                <TableCell>{channel.share === null ? "계산 안 함" : `${Math.round(channel.share * 100)}%`}</TableCell>
                {/* Keep the color of the channel even when rows are reordered. */}
                <TableCell>
                  <Sparkline
                    className="chart-row-trend"
                    label={`${channel.label} 최근 8주 접수`}
                    data={report.recent.map((week) => week[channel.key])}
                    color={channelColors[channel.key]}
                    formatValue={count}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </section>
  );
}

const everyChannel = "all";

export function ChartDashboardDemo() {
  const [month, setMonth] = React.useState(monthOptions[0].value);
  const [focus, setFocus] = React.useState<string>(everyChannel);
  const hintId = React.useId();
  const report = monthReport(month);
  const label = monthOptions.find((option) => option.value === month)?.label;
  const emphasized = channels.find((channel) => channel.key === focus)?.key;
  return (
    <div className="chart-preview">
      <div className="chart-controls">
        <Select className="chart-select" label="조회 월" options={monthOptions} value={month} onValueChange={setMonth} />
        <Select
          className="chart-select"
          label="강조할 채널"
          options={[{ value: everyChannel, label: "전체 비교" }, ...channels.map(({ key, label }) => ({ value: key, label }))]}
          value={focus}
          onValueChange={setFocus}
        />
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
            차트를 누르거나 포커스한 뒤 방향키로 주를 고르면 그 주의 값이 옆에 표시됩니다. 같은 주를 다시 누르거나 Esc를 누르거나 차트 밖을 누르면 해제됩니다. 다른 차트에서 고르면 앞에서 고른 주도 해제됩니다. 작은 추이선은 지표마다 눈금이 달라 높이를 서로 비교할 수 없습니다. 처리율은 0%부터 그리지 않으므로 선의 방향만 읽습니다.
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
