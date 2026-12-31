import * as React from "react";
import {
  Button, Card, Chip, DataGrid, EmptyState, Heading, Progress, Segmented, Select, Skeleton, type DataGridColumn,
} from "@idenflu/idf-ui-react";
import { ClockIcon, KeyboardArrowRightIcon, RotateIcon, PercentIcon, RefundIcon } from "@idenflu/idf-ui-react/icons";
import { LoadError, PageHead, useEnhancedLayout } from "../shared/AppFrame";
import { manwon } from "../shared/format";
import { useLoad, type Loaded } from "../shared/hooks";
import type { BranchResult, DashboardApi, Summary } from "./api";
import { BranchDrawer } from "./BranchDrawer";
import { branches, closedOn, type Task } from "./data";
import { branchName, taskKinds } from "./labels";
import { MetricDrawer } from "./MetricDrawer";
import { compare, metricIds, metrics, ratio, show, type MetricId } from "./rules";
import { SalesChart, SalesPanel } from "./Sales";

const periods = [{ value: "7", label: "최근 7일" }, { value: "28", label: "최근 4주" }, { value: "84", label: "최근 12주" }];
const branchOptions = [{ value: "all", label: "전체 매장" }, ...branches.map(({ id, name }) => ({ value: id, label: name }))];

function Metrics({ data, onOpen }: { data: Summary; onOpen: (id: MetricId) => void }) {
  return (
    <dl className="dash-metrics app-surface">
      {metricIds.map((id) => {
        const metric = metrics[id];
        return (
          <div key={id}>
            <dt><button type="button" className="app-text-button" onClick={() => onOpen(id)}>{metric.label}<span className="app-hidden"> 상세 보기</span><KeyboardArrowRightIcon /></button></dt>
            <dd><strong className="app-number">{show(metric, data.total, true)}</strong><span className="app-sub">{compare(metric, data.total, data.previous)}</span></dd>
          </div>
        );
      })}
    </dl>
  );
}

function WaitingTasks({ tasks, onOpenTasks }: { tasks: Loaded<Task[]>; onOpenTasks: () => void }) {
  const enhanced = useEnhancedLayout();
  const waiting = tasks.data?.filter((task) => task.state === "waiting") ?? [];
  return (
    <section className={enhanced ? "pane queue app-stack" : "app-panel app-stack"} aria-labelledby="dash-tasks-title">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="dash-tasks-title">
          {enhanced ? "승인 대기" : "기다리는 요청"}{tasks.data && <span className={enhanced ? "count" : undefined}> {waiting.length}건</span>}
        </Heading>
        <Button size="sm" variant="ghost" color="secondary" onClick={onOpenTasks}>모두 보기</Button>
      </div>
      {tasks.loading ? <Skeleton shape="rounded" height={180} />
        : tasks.failed ? <LoadError target="승인 요청을" onRetry={tasks.reload} />
        : waiting.length === 0 ? <EmptyState size="sm" titleAs="p" title="기다리는 요청이 없습니다" />
        : (
          <ul className="dash-waiting">
            {waiting.slice(0, 4).map((task) => {
              const Icon = { refund: RefundIcon, schedule: ClockIcon, discount: PercentIcon }[task.kind];
              return (
                <li key={task.id}>
                  {enhanced && <span className={`badge-icon ${task.kind}`} aria-hidden="true"><Icon /></span>}
                  <span>{task.title}<span className="app-sub">{branchName(task.branch)} · {task.requestedAt.slice(5)}</span></span>
                  {enhanced ? <span className="task-kind">{taskKinds[task.kind]}</span> : <Chip size="sm" variant="outline">{taskKinds[task.kind]}</Chip>}
                </li>
              );
            })}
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
  const enhanced = useEnhancedLayout();
  const load = React.useCallback((signal: AbortSignal) => api.summary(days, branch, signal), [api, days, branch]);
  const summary = useLoad(load);
  const [opened, setOpened] = React.useState<string | null>(null);
  const [metric, setMetric] = React.useState<MetricId | null>(null);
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
      // 나눌 이전 매출이 없으면 0%가 아니라 빈 값입니다. 정렬할 때도 마지막에 둡니다.
      accessor: (row) => (row.previous.amount ? Math.round(ratio(row.amount - row.previous.amount, row.previous.amount) * 10) / 10 : null),
      cell: (row) => {
        if (!row.previous.amount) return row.previous.records ? "이전 0원" : "이전 없음";
        const change = Number(ratio(row.amount - row.previous.amount, row.previous.amount).toFixed(1));
        const text = `${change > 0 ? "+" : ""}${change.toFixed(1)}%`;
        return enhanced && change ? <span className={change > 0 ? "rise" : "drop"}>{text}</span> : text;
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

  const waiting = <WaitingTasks tasks={tasks} onOpenTasks={onOpenTasks} />;
  return (
    <>
      <div className="board-head">
        <PageHead title="매장 운영 현황" description={`${closedOn.replace(/-/g, ".")} 마감 기준`}>
          <Button variant="outline" color="secondary" loading={summary.loading} onClick={() => { summary.reload(); tasks.reload(); }}>
            <RotateIcon />새로고침
          </Button>
        </PageHead>

        <div className="dash-conditions">
          <Segmented label="조회 기간" options={periods} value={String(days)} onValueChange={(value) => onDaysChange(Number(value))} />
          <Select label="매장" hideLabel options={branchOptions} value={branch} onValueChange={onBranchChange} className="dash-branch" />
        </div>
      </div>
      <p className="app-hidden" role="status">{summary.loading ? "실적을 불러오는 중입니다." : hasSales ? `${period} 실적을 표시합니다.` : ""}</p>

      {summary.failed && <LoadError target="실적을" onRetry={summary.reload} />}
      {summary.loading && <><Skeleton shape="rounded" height={104} /><Skeleton shape="rounded" height={320} /></>}
      {data && !hasSales && (
        <EmptyState title="집계된 실적이 없습니다" titleAs="h2"
          description={branch === "all" ? "첫 영업일을 마감하면 실적이 나타납니다." : `${branchName(branch)}은 아직 영업을 시작하지 않았습니다.`}
          actions={branch !== "all" && <Button variant="outline" color="secondary" onClick={() => onBranchChange("all")}>전체 매장 보기</Button>} />
      )}
      {data && hasSales && (enhanced
        ? <SalesPanel data={data} period={period} onOpen={setMetric} />
        : <Metrics data={data} onOpen={setMetric} />)}
      <div className={enhanced && hasSales ? "board-bottom" : "board-flow"}>
        {!enhanced && (
          <div className="dash-main">
            {data && hasSales && (
              <Card className="dash-chart app-stack app-surface">
                <Heading as="h2" size="sm">매출 추이</Heading>
                <SalesChart data={data} period={period} />
              </Card>
            )}
            {waiting}
          </div>
        )}
        {data && hasSales && (
          <div className={enhanced ? "board-table pane" : "board-flow"}>
            <DataGrid className={enhanced ? "entry-grid" : "app-surface"}
              classNames={enhanced ? { row: "entry-row", cell: "entry-cell", headerCell: "entry-th" } : undefined}
              label="매장별 실적" rows={data.branches} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => row.name}
              defaultSort={{ columnId: "amount", direction: "desc" }} pagination={false} searchable={false} cardBreakpoint={640}
              showColumnFilterToggle={false} showDensityToggle={false} showColumnVisibility={false}
              exportable exportFormats={["csv"]} exportFileName={`매장별-실적-${closedOn}`} />
          </div>
        )}
        {enhanced && waiting}
      </div>
      <MetricDrawer api={api} id={metric} days={days} branch={branch} onClose={() => setMetric(null)} />
      <BranchDrawer api={api} id={opened} days={days} period={period} onClose={() => setOpened(null)}
        onSelect={(id) => { onBranchChange(id); setOpened(null); }} />
    </>
  );
}
