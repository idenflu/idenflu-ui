import { manwon, number, won } from "../shared/format";
import type { Day } from "./data";

/** records는 집계한 일별 내역 수입니다. 매출이 0원인 날과 내역이 아예 없는 날을 이 값으로 구분합니다. */
export type Totals = { amount: number; orders: number; canceled: number; records: number };
export type MetricId = "amount" | "orders" | "average" | "canceled";
export type Metric = {
  label: string;
  /** 상세에 적는 계산 기준입니다. */
  basis: string;
  /** 나눌 주문이 없으면 0이 아니라 null입니다. */
  valueOf: (totals: Totals) => number | null;
  format: (value: number) => string;
  /** 지표 칸에 줄여 적는 형식입니다. 생략하면 format과 같습니다. */
  short?: (value: number) => string;
  /** 비율은 증감률 대신 %p 차이로 비교합니다. */
  points?: boolean;
};

export const sum = (days: readonly Day[]): Totals => days.reduce((total, day) => ({
  amount: total.amount + day.amount, orders: total.orders + day.orders, canceled: total.canceled + day.canceled, records: total.records + 1,
}), { amount: 0, orders: 0, canceled: 0, records: 0 });

const round = (value: number) => Math.round(value * 10) / 10;
export const ratio = (part: number, whole: number) => (whole ? (part / whole) * 100 : 0);

export const metrics: Record<MetricId, Metric> = {
  amount: {
    label: "매출", basis: "매장별 하루 결제 금액을 모두 더합니다. 지표에는 만원 단위로 반올림해 표시합니다.",
    valueOf: (totals) => totals.amount, format: won, short: manwon,
  },
  orders: {
    label: "주문", basis: "매장별 하루 주문 건수를 모두 더합니다. 취소한 주문도 포함합니다.",
    valueOf: (totals) => totals.orders, format: (value) => `${number(value)}건`,
  },
  average: {
    label: "주문당 금액", basis: "매출 합계를 주문 합계로 나누고 원 단위로 반올림합니다. 날짜별 값을 다시 평균 내지 않습니다.",
    valueOf: (totals) => (totals.orders ? Math.round(totals.amount / totals.orders) : null), format: won,
  },
  canceled: {
    label: "취소율", basis: "취소 합계를 주문 합계로 나눕니다. 이전 기간과는 %p 차이로 비교합니다.",
    valueOf: (totals) => (totals.orders ? ratio(totals.canceled, totals.orders) : null), format: (value) => `${value.toFixed(1)}%`, points: true,
  },
};
export const metricIds = Object.keys(metrics) as MetricId[];

export const show = (metric: Metric, totals: Totals, short = false) => {
  const value = metric.valueOf(totals);
  return value === null ? "계산할 수 없음" : ((short && metric.short) || metric.format)(value);
};

/** 비교할 수 없으면 이유를, 비교할 수 있으면 이전 기간 대비 증감률이나 %p 차이를 돌려줍니다. */
export function changeOf(metric: Metric, current: Totals, previous: Totals): string | number {
  if (!previous.records) return "이전 기간의 내역 없음";
  const now = metric.valueOf(current), before = metric.valueOf(previous);
  if (now === null) return "주문이 0건이라 계산할 수 없음";
  if (before === null) return "이전 기간 주문이 0건이라 비교할 수 없음";
  if (!metric.points && before === 0) return now === 0 ? "이전 기간과 같음" : `이전 기간이 ${metric.format(0)}이라 증감률 없음`;
  return round(metric.points ? now - before : ratio(now - before, before));
}

export function compare(metric: Metric, current: Totals, previous: Totals): string {
  const change = changeOf(metric, current, previous);
  if (typeof change === "string") return change;
  return change === 0 ? "이전 기간과 같음" : `이전 기간보다 ${Math.abs(change)}${metric.points ? "%p" : "%"} ${change > 0 ? "증가" : "감소"}`;
}

/** 두 기간의 값을 그대로 뺀 차이입니다. 한쪽이라도 계산할 수 없으면 null입니다. */
export function gapOf(metric: Metric, current: Totals, previous: Totals): string | null {
  const now = metric.valueOf(current), before = metric.valueOf(previous);
  if (!previous.records || now === null || before === null) return null;
  const gap = metric.points ? round(now - before) : now - before;
  const sign = gap > 0 ? "+" : gap < 0 ? "-" : "";
  return `${sign}${metric.points ? `${Math.abs(gap).toFixed(1)}%p` : metric.format(Math.abs(gap))}`;
}
