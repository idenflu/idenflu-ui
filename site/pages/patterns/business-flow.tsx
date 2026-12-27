import { Link, Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow } from "@idenflu/idf-ui-react";
import { documentHref } from "../../document-routes";
import { TemplateActions } from "../../templates/actions";
import { templates, type TemplateId } from "../../templates/catalog";

/** The runnable template of a flow. It is the same app the Templates document offers, loaded only when opened. */
export function FlowExample({ id }: { id: TemplateId }) {
  const template = templates.find((item) => item.id === id)!;
  return (
    <>
      <TemplateActions id={id} title={template.title} tasks={template.tasks} />
      <p className="site-caption">
        예제 데이터는 브라우저 메모리에만 있어 새로고침하면 처음으로 돌아갑니다.{template.kept && ` 다만 ${template.kept}`} 다른 업무 화면과 적용할 테마는{" "}
        <Link href={documentHref("templates", "templates-theme")}>Templates</Link>에서 고릅니다.
      </p>
    </>
  );
}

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
