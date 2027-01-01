import * as React from "react";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@idenflu/idf-ui-react";

/** Compares one component across two props. Use it inside an ExampleFrame with layout="table". */
export function ExampleMatrix({ label, corner, columns, rows }: {
  label: string;
  /** Name of the prop the rows stand for. */
  corner: string;
  columns: readonly string[];
  rows: readonly { name: string; attributes?: Record<`data-${string}`, string>; cells: readonly React.ReactNode[] }[];
}) {
  return (
    <Table className="site-example-matrix" aria-label={label} scrollLabel={`${label} 가로 스크롤`}>
      <TableHeader>
        <TableRow>
          <TableHeaderCell scope="col">{corner}</TableHeaderCell>
          {columns.map((name) => <TableHeaderCell key={name} scope="col">{name}</TableHeaderCell>)}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(({ name, attributes, cells }) => (
          <TableRow key={name} {...attributes}>
            <TableHeaderCell scope="row"><code>{name}</code></TableHeaderCell>
            {cells.map((cell, index) => <TableCell key={columns[index]}>{cell}</TableCell>)}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
