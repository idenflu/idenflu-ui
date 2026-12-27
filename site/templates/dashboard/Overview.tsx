import * as React from "react";
import {
  Button, Card, Chip, DataGrid, EmptyState, Heading, LineChart, Progress, Segmented, Select, Skeleton, type DataGridColumn,
} from "@idenflu/idf-ui-react";
import { RotateIcon } from "@idenflu/idf-ui-react/icons";
import { LoadError, PageHead } from "../shared/AppFrame";
import { manwon, number, won } from "../shared/format";
import { useLoad, type Loaded } from "../shared/hooks";
import type { BranchResult, DashboardApi, Summary, Totals } from "./api";
import { BranchDrawer } from "./BranchDrawer";
import { branches, closedOn, type Task } from "./data";
import { branchName, taskKinds } from "./labels";

const periods = [{ value: "7", label: "최근 7일" }, { value: "28", label: "최근 4주" }, { value: "84", label: "최근 12주" }];
const branchOptions = [{ value: "all", label: "전체 매장" }, ...branches.map(({ id, name }) => ({ value: id, label: name }))];

const ratio = (part: number, whole: number) => (whole ? (part / whole) * 100 : 0);
const average = (totals: Totals) => (totals.orders ? Math.round(totals.amount / totals.orders) : 0);

/** 증감을 색이나 화살표가 아닌 말로 적습니다. */
function difference(current: number, previous: number) {
  const change = Math.round(ratio(current - previous, previous) * 10) / 10;
  return change === 0 ? "이전 기간과 같음" : `이전 기간보다 ${Math.abs(change)}% ${change > 0 ? "증가" : "감소"}`;
}

function Metrics({ data }: { data: Summary }) {
  const { total, previous } = data;
  const canceled = ratio(total.canceled, total.orders), before = ratio(previous.canceled, previous.orders);
  const gap = Math.round((canceled - before) * 10) / 10;
  const items = [
    { label: "매출", value: manwon(total.amount), note: difference(total.amount, previous.amount) },
    { label: "주문", value: `${number(total.orders)}건`, note: difference(total.orders, previous.orders) },
    { label: "주문당 금액", value: won(average(total)), note: difference(average(total), average(previous)) },
    { label: "취소율", value: `${canceled.toFixed(1)}%`, note: gap === 0 ? "이전 기간과 같음" : `이전 기간보다 ${Math.abs(gap)}%p ${gap > 0 ? "증가" : "감소"}` },
  ];
  return (
    <dl className="dash-metrics">
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd><strong className="app-number">{item.value}</strong><span className="app-sub">{item.note}</span></dd>
        </div>
      ))}
    </dl>
  );
}

function WaitingTasks({ tasks, onOpenTasks }: { tasks: Loaded<Task[]>; onOpenTasks: () => void }) {
  const waiting = tasks.data?.filter((task) => task.state === "waiting") ?? [];
  return (
    <section className="app-panel app-stack" aria-labelledby="dash-tasks-title">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="dash-tasks-title">기다리는 요청{tasks.data ? ` ${waiting.length}건` : ""}</Heading>
        <Button size="sm" variant="ghost" color="secondary" onClick={onOpenTasks}>모두 보기</Button>
      </div>
      {tasks.loading ? <Skeleton shape="rounded" height={180} />
        : tasks.failed ? <LoadError target="승인 요청을" onRetry={tasks.reload} />
        : waiting.length === 0 ? <EmptyState size="sm" titleAs="p" title="기다리는 요청이 없습니다" />
        : (
          <ul className="dash-waiting">
            {waiting.slice(0, 4).map((task) => (
              <li key={task.id}>
                <span>{task.title}<span className="app-sub">{branchName(task.branch)} · {task.requestedAt.slice(5)}</span></span>
                <Chip size="sm" variant="outline">{taskKinds[task.kind]}</Chip>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}

export function Overview({ api, tasks, days, onDaysChange, branch, onBranchChange, onOpenTasks }: {
  api: DashboardApi;
  tasks: Loaded<Task[]>;
  days: number;
  onDaysChange: (days: number) => void;
  branch: string;
  onBranchChange: (branch: string) => void;
  onOpenTasks: () => void;
}) {
  const load = React.useCallback((signal: AbortSignal) => api.summary(days, branch, signal), [api, days, branch]);
  const summary = useLoad(load);
  const [opened, setOpened] = React.useState<string | null>(null);
  const period = periods.find((item) => item.value === String(days))!.label;
  const data = summary.data;
  const hasSales = !!data?.points.length;

  const columns: DataGridColumn<BranchResult>[] = [
    {
      id: "name", header: "매장", accessor: (row) => row.name, card: "title", minWidth: 130, flex: 2,
      cell: (row) => <button type="button" className="app-text-button" onClick={() => setOpened(row.id)}>{row.name}</button>,
    },
    { id: "amount", header: "매출", accessor: (row) => row.amount, align: "end", minWidth: 120, flex: 1, cell: (row) => manwon(row.amount) },
    {
      id: "change", header: "이전 대비", align: "end", minWidth: 110, flex: 1,
      accessor: (row) => Math.round(ratio(row.amount - row.previousAmount, row.previousAmount) * 10) / 10,
      cell: (row) => {
        const change = ratio(row.amount - row.previousAmount, row.previousAmount);
        return `${change > 0 ? "+" : ""}${change.toFixed(1)}%`;
      },
    },
    {
      id: "target", header: "목표 달성률", minWidth: 180, flex: 2, accessor: (row) => Math.round(ratio(row.amount, row.target)),
      cell: (row) => {
        const reached = Math.round(ratio(row.amount, row.target));
        return (
          <span className="dash-target">
            <Progress aria-label={`${row.name} 목표 달성률`} value={Math.min(reached, 100)} max={100} thickness="thin" color={reached >= 100 ? "success" : "primary"} />
            <span className="app-number">{reached}%</span>
          </span>
        );
      },
    },
    {
      id: "canceled", header: "취소율", align: "end", minWidth: 90, flex: 1,
      accessor: (row) => Math.round(ratio(row.canceled, row.orders) * 10) / 10, cell: (row) => `${ratio(row.canceled, row.orders).toFixed(1)}%`,
    },
  ];

  return (
    <>
      <PageHead title="매장 운영 현황" description={`${closedOn.replace(/-/g, ".")} 마감 기준`}>
        <Button variant="outline" color="secondary" loading={summary.loading} onClick={() => { summary.reload(); tasks.reload(); }}>
          <RotateIcon />새로고침
        </Button>
      </PageHead>

      <div className="dash-conditions">
        <Segmented label="조회 기간" options={periods} value={String(days)} onValueChange={(value) => onDaysChange(Number(value))} />
        <Select label="매장" hideLabel options={branchOptions} value={branch} onValueChange={onBranchChange} className="dash-branch" />
      </div>
      <p className="app-hidden" role="status">{summary.loading ? "실적을 불러오는 중입니다." : hasSales ? `${period} 실적을 표시합니다.` : ""}</p>

      {summary.failed && <LoadError target="실적을" onRetry={summary.reload} />}
      {summary.loading && <><Skeleton shape="rounded" height={104} /><Skeleton shape="rounded" height={320} /></>}
      {data && !hasSales && (
        <EmptyState title="집계된 실적이 없습니다" titleAs="h2"
          description={branch === "all" ? "첫 영업일을 마감하면 실적이 나타납니다." : `${branchName(branch)}은 아직 영업을 시작하지 않았습니다.`}
          actions={branch !== "all" && <Button variant="outline" color="secondary" onClick={() => onBranchChange("all")}>전체 매장 보기</Button>} />
      )}
      {data && hasSales && <Metrics data={data} />}
      <div className="dash-main">
        {data && hasSales && (
          <Card className="dash-chart app-stack">
            <Heading as="h2" size="sm">매출 추이</Heading>
            <LineChart label={`${period} 매출 추이`} data={data.points} categoryKey="key" height={260} legend="top" emphasizedKey="amount"
              series={[{ key: "amount", label: period }, { key: "previous", label: "이전 기간", dash: "dashed" }]}
              formatCategory={(point) => point.label} formatCategoryDetail={(point) => point.detail}
              formatValue={manwon} formatTick={manwon} />
          </Card>
        )}
        <WaitingTasks tasks={tasks} onOpenTasks={onOpenTasks} />
      </div>
      {data && hasSales && (
        <DataGrid label="매장별 실적" rows={data.branches} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => row.name}
          defaultSort={{ columnId: "amount", direction: "desc" }} pagination={false} searchable={false} cardBreakpoint={640}
          showColumnFilterToggle={false} showDensityToggle={false} showColumnVisibility={false}
          exportable exportFormats={["csv"]} exportFileName={`매장별-실적-${closedOn}`} />
      )}
      <BranchDrawer api={api} id={opened} days={days} period={period} onClose={() => setOpened(null)}
        onSelect={(id) => { onBranchChange(id); setOpened(null); }} />
    </>
  );
}
