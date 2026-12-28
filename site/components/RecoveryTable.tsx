import { Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow } from "@idenflu/idf-ui-react";

export type RecoveryRow = readonly [situation: string, screen: string, next: string];

/** What a failure looks like and how the user goes on from it. */
export function RecoveryTable({ label, rows }: { label: string; rows: readonly RecoveryRow[] }) {
  return (
    <TableContainer label={label}>
      <Table size="sm">
        <caption className="sr-only">{label}: 상황, 화면에 남는 것과 다음 행동</caption>
        <TableHeader>
          <TableRow>
            <TableHeaderCell scope="col">상황</TableHeaderCell>
            <TableHeaderCell scope="col">화면에 남는 것</TableHeaderCell>
            <TableHeaderCell scope="col">다음 행동</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([situation, screen, next]) => (
            <TableRow key={situation}>
              <TableHeaderCell scope="row">{situation}</TableHeaderCell>
              <TableCell>{screen}</TableCell>
              <TableCell>{next}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
