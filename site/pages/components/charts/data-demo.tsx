import * as React from "react";
import { BarChart, LineChart, Select } from "@idenflu/idf-ui-react";
import { monthReport } from "./chart-data";

type Row = { id: string; name: string; tick: string; value: number | null };
type Case = {
  label: string;
  rows: readonly Row[];
  /** What the chart does with this input. */
  result: string;
  format?: (value: number) => string;
  incompleteKeys?: readonly string[];
};

const recent = monthReport("2026-11")!.recent;
const weekly = (values: readonly (number | null)[]): Row[] =>
  values.map((value, index) => ({ id: recent[index].id, name: recent[index].label, tick: recent[index].tick, value }));
const year: Row[] = Array.from({ length: 52 }, (_, index) => {
  const day = new Date(2026, 0, 1 + index * 7), name = `${day.getMonth() + 1}월 ${Math.ceil(day.getDate() / 7)}주`;
  return { id: `week-${index + 1}`, name, tick: `${Math.ceil(day.getDate() / 7)}주`, value: 38 + ((index * 17) % 23) + Math.round(index / 4) };
});

const cases = {
  incomplete: {
    label: "집계 중인 주",
    rows: weekly([36, 44, 40, 49, 42, 51, 47, 21]),
    incompleteKeys: [recent[7].id],
    result: "마지막 주의 막대를 빗금으로 그리고 축 이름에 ‘집계 중’을 적습니다. 자리가 없으면 범례에서 빗금의 뜻을 알립니다. 꺾은선은 집계 중인 값도 그대로 잇습니다.",
  },
  negative: {
    label: "음수",
    rows: weekly([6, 7, 4, 8, -4, 7, -1, 6]),
    result: "기준선 아래로 그리고 숫자도 막대 아래에 적습니다. 축 이름은 가장 낮은 막대 아래에 놓습니다.",
  },
  missing: {
    label: "집계 없음",
    rows: weekly([36, 44, 0, 49, null, null, 47, 58]),
    result: "null은 ‘없음’으로 적고 선을 끊습니다. 10월 3주의 0건은 관측한 값이라 0으로 적습니다.",
  },
  decimal: {
    label: "소수",
    rows: weekly([0.42, 0.51, 0.38, 0.47, 0.44, 0.56, 0.49, 0.53]),
    format: (value: number) => `${value}시간`,
    result: "값의 크기에 맞춰 눈금 간격을 0.2로 줄입니다.",
  },
  thousands: {
    label: "네 자리 이상",
    rows: weekly([3120, 3480, 2960, 4010, 3890, 4230, 3760, 4410]),
    result: "축, 막대와 읽기 영역에 같은 천 단위 구분 기호를 씁니다.",
  },
  year: {
    label: "52주",
    rows: year,
    result: "막대 폭을 줄이고 숫자를 생략합니다. 축에는 겹치지 않는 만큼만 월을 포함한 이름을 적습니다.",
  },
  invalid: {
    label: "숫자가 아닌 값",
    rows: weekly([36, 44, NaN, 49, 42, Infinity, 47, 58]),
    result: "NaN과 무한대는 ‘없음’으로 표시하고 원래 값을 콘솔에 알립니다.",
  },
  empty: { label: "빈 배열", rows: [], result: "축과 범례를 그리지 않고 안내 문구를 표시합니다." },
} satisfies Record<string, Case>;
type CaseKey = keyof typeof cases;

/** The same rows in both charts, so a missing value can be compared with zero. */
export function ChartDataDemo() {
  const [key, setKey] = React.useState<CaseKey>("incomplete");
  const current: Case = cases[key];
  const shared = {
    data: current.rows,
    categoryKey: "id" as const,
    formatCategory: (row: Row) => row.name,
    formatCategoryTick: (row: Row) => row.tick,
    formatValue: current.format ?? ((value: number) => `${value.toLocaleString("ko-KR")}건`),
    series: [{ key: "value" as const, label: "접수" }],
  };
  return (
    <div className="chart-preview">
      <div className="chart-controls">
        <Select
          className="chart-select"
          label="입력 데이터"
          options={Object.entries(cases).map(([value, { label }]) => ({ value, label }))}
          value={key}
          onValueChange={(value) => setKey(value as CaseKey)}
        />
      </div>
      <p role="status" className="chart-note">{current.result}</p>
      <div className="chart-board">
        <div className="chart-panels">
          <section className="chart-panel" aria-label={`BarChart · ${current.label}`}>
            <BarChart key={key} label={`${current.label} 막대`} incompleteKeys={current.incompleteKeys} {...shared} />
          </section>
          <section className="chart-panel" aria-label={`LineChart · ${current.label}`}>
            <LineChart key={key} label={`${current.label} 꺾은선`} {...shared} />
          </section>
        </div>
      </div>
    </div>
  );
}

/** A rate moves in a narrow band near the target, so its axis starts above zero. */
export function ChartDomainDemo() {
  return (
    <div className="chart-preview">
      <div className="chart-board">
        <section className="chart-panel" aria-label="처리율과 목표">
          <LineChart
            label="최근 8주 처리율"
            data={recent}
            categoryKey="id"
            formatCategory={(week) => week.label}
            formatCategoryTick={(week) => week.tick}
            formatValue={(value) => `${value}%`}
            formatTick={(value) => `${value}%`}
            series={[{ key: "rate", label: "처리율" }]}
            domain="auto"
            referenceLine={{ value: 90, label: "목표 90%" }}
          />
        </section>
      </div>
    </div>
  );
}
