import { LineChart, Sparkline } from "@idenflu/idf-ui-react";
import { KeyboardArrowRightIcon, TrendingDownIcon, TrendingUpIcon } from "@idenflu/idf-ui-react/icons";
import { useEnhancedLayout } from "../shared/AppFrame";
import { manwon } from "../shared/format";
import type { Summary } from "./api";
import { changeOf, metrics, show, type MetricId } from "./rules";

type SalesProps = { data: Summary; period: string };
type OpenMetric = (id: MetricId) => void;

export function SalesChart({ data, period }: SalesProps) {
  const enhanced = useEnhancedLayout();
  return (
    <LineChart label={`${period} 매출 추이`} data={data.points} categoryKey="key" height={enhanced ? 202 : 260}
      legend="top" legendAlign={enhanced ? "end" : undefined} emphasizedKey="amount" curve={enhanced ? "smooth" : undefined}
      series={[
        { key: "amount", label: period },
        { key: "previous", label: "이전 기간", dash: "dashed", color: enhanced ? "var(--muted-line)" : undefined },
      ]}
      formatCategory={(point) => point.label} formatCategoryDetail={(point) => point.detail}
      formatValue={manwon} formatTick={manwon} />
  );
}

function Change({ id, data }: { id: MetricId; data: Summary }) {
  const metric = metrics[id];
  const change = changeOf(metric, data.total, data.previous);
  if (typeof change === "string" || change === 0) return <span className="dim">{change || "이전 기간과 같음"}</span>;
  const increased = change > 0;
  const positive = id === "canceled" ? !increased : increased;
  return (
    <span className="delta">
      <b className={positive ? "rise" : "drop"}>
        {increased ? <TrendingUpIcon /> : <TrendingDownIcon />}
        {Math.abs(change)}{metric.points ? "%p" : "%"}
        <span className="app-hidden">{increased ? " 증가" : " 감소"}</span>
      </b>
      <span className="dim">이전 기간 대비</span>
    </span>
  );
}

function MetricValue({ id, data, onOpen }: { id: MetricId; data: Summary; onOpen: OpenMetric }) {
  const metric = metrics[id];
  const amount = show(metric, data.total, true);
  const unit = { amount: "만원", orders: "건", average: "원", canceled: "%" }[id];
  return (
    <div>
      <button type="button" className="metric-open" onClick={() => onOpen(id)}>
        {metric.label}{id === "amount" && " 추이"}<span className="app-hidden"> 상세 보기</span><KeyboardArrowRightIcon />
      </button>
      <div className={id === "amount" ? "sales-number" : undefined}>
        <strong className="amount">
          {amount.endsWith(unit) ? <>{amount.slice(0, -unit.length)}<small>{unit}</small></> : amount}
        </strong>
        <Change id={id} data={data} />
      </div>
    </div>
  );
}

const signals = [["orders", "series-1"], ["average", "series-2"], ["canceled", "series-4"]] as const;

export function SalesPanel({ data, period, onOpen }: SalesProps & { onOpen: OpenMetric }) {
  return (
    <div className="board-grid">
      <section className="pane performance" aria-label="매출 추이">
        <MetricValue id="amount" data={data} onOpen={onOpen} />
        <SalesChart data={data} period={period} />
      </section>
      <section className="pane signals" aria-label="주요 지표">
        {signals.map(([id, color]) => (
          <div className="signal" key={id}>
            <MetricValue id={id} data={data} onOpen={onOpen} />
            <Sparkline label={`${period} ${metrics[id].label} 추이`} data={data.points.map(metrics[id].valueOf)}
              color={color} height={44} curve="smooth" formatValue={metrics[id].format} />
          </div>
        ))}
      </section>
    </div>
  );
}
