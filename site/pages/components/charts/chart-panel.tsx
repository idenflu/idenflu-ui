import * as React from "react";
import {
  Button, Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow,
} from "@idenflu/idf-ui-react";
import { TableIcon } from "@idenflu/idf-ui-react/icons";
import type { WeekRow } from "./chart-data";

/** Title, period and the view switch. The button stays mounted, so it keeps focus when the view changes. */
export function ChartPanel({ title, meta, icon, action, chart, table }: {
  title: string;
  meta: string;
  icon: React.ReactNode;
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
          {asTable ? icon : <TableIcon size={16} />}{next}
        </Button>
      </header>
      {action}
      {asTable ? table : chart}
    </section>
  );
}

/**
 * The chosen week belongs to the app, so the keyboard takes it to the table and back. A press on the view
 * switch is outside the chart and releases it, like any other.
 * A week that left the period is not chosen again when it comes back.
 */
export function useChosenWeek(weeks: readonly WeekRow[]) {
  const [chosen, setChosen] = React.useState<string | null>(null);
  if (chosen !== null && !weeks.some((week) => week.id === chosen)) setChosen(null);
  return [chosen, setChosen] as const;
}

/** The values behind a chart. A week that is still chosen is marked here too. */
export function WeekTable({ label, weeks, columns, chosen }: {
  label: string;
  weeks: readonly WeekRow[];
  columns: readonly { label: string; cell: (week: WeekRow) => string }[];
  chosen: string | null;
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
          {weeks.map((week) => (
            <TableRow key={week.id} data-selected={week.id === chosen || undefined} aria-current={week.id === chosen || undefined}>
              <TableHeaderCell scope="row">{week.label}</TableHeaderCell>
              {columns.map((column) => <TableCell key={column.label}>{column.cell(week)}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
