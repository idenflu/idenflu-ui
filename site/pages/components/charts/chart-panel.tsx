import * as React from "react";
import {
  Button, Icon, Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow,
} from "@idenflu/idf-ui-react";
import type { ChartWeek } from "./chart-data";

/** Title, period and the view switch. The button stays mounted, so it keeps focus when the view changes. */
export function ChartPanel({ title, meta, icon, action, chart, table }: {
  title: string;
  meta: string;
  icon: "chart-bar" | "chart-line";
  action?: React.ReactNode;
  chart: React.ReactNode;
  table: React.ReactNode;
}) {
  const [asTable, setAsTable] = React.useState(false);
  const next = asTable ? "차트로 보기" : "표로 보기";
  return (
    <section className="chart-panel" aria-label={title}>
      <header className="chart-panel-header">
        <div>
          <h3>{title}</h3>
          <p>{meta}</p>
        </div>
        <Button size="sm" variant="ghost" color="secondary" aria-label={`${title} ${next}`} onClick={() => setAsTable(!asTable)}>
          <Icon name={asTable ? icon : "table"} size={16} />{next}
        </Button>
      </header>
      {action}
      {asTable ? table : chart}
    </section>
  );
}

/** The values behind a chart. The week kept in the chart stays marked here. */
export function WeekTable({ label, weeks, columns, chosenIndex }: {
  label: string;
  weeks: readonly ChartWeek[];
  columns: readonly { label: string; cells: readonly string[] }[];
  chosenIndex: number | null;
}) {
  return (
    <TableContainer label={`${label} 표`}>
      <Table size="sm" className="chart-table">
        <caption className="sr-only">{label}</caption>
        <TableHeader>
          <TableRow>
            <TableHeaderCell scope="col">주</TableHeaderCell>
            {columns.map((column) => <TableHeaderCell key={column.label} scope="col">{column.label}</TableHeaderCell>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {weeks.map((week, index) => (
            <TableRow key={week.id} data-selected={index === chosenIndex || undefined} aria-current={index === chosenIndex || undefined}>
              <TableHeaderCell scope="row">{week.label}</TableHeaderCell>
              {columns.map((column) => <TableCell key={column.label}>{column.cells[index]}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
