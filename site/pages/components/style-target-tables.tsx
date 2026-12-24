import { Table, TableContainer, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from "@idenflu/idf-ui-react";

/** classNames 키 하나가 붙는 요소와 개수입니다. */
export type ClassNameRow = readonly [key: string, element: string, count: string];
/** 앱이 의존해도 되는 상태 속성입니다. 대상은 className 또는 classNames 키로 적습니다. */
export type StateRow = readonly [target: string, attribute: string, shown: string, omitted: string];

function StyleTable({ label, headers, rows }: { label: string; headers: readonly string[]; rows: readonly (readonly string[])[] }) {
  return <TableContainer label={label} className="site-convenience-api-table"><Table size="sm">
    <caption className="sr-only">{label}</caption>
    <TableHeader><TableRow>{headers.map(header => <TableHeaderCell key={header} scope="col">{header}</TableHeaderCell>)}</TableRow></TableHeader>
    <TableBody>{rows.map(([name, ...cells]) => <TableRow key={[name, cells[0]].join(" ")}>
      <TableHeaderCell scope="row"><code>{name}</code></TableHeaderCell>
      {cells.map((cell, index) => <TableCell key={headers[index + 1]}>{cell}</TableCell>)}
    </TableRow>)}</TableBody>
  </Table></TableContainer>;
}

export function ClassNamesTable({ label, rows }: { label: string; rows: readonly ClassNameRow[] }) {
  return <StyleTable label={label} headers={["키", "붙는 요소", "개수"]} rows={rows} />;
}

export function StateTable({ label, rows }: { label: string; rows: readonly StateRow[] }) {
  return <StyleTable label={label} headers={["대상", "속성과 값", "표시하는 때", "그 밖의 상태"]} rows={rows} />;
}
