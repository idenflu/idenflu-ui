import {
  Link,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@idenflu/idf-ui-react";

const projects = [
  { id: "center", name: "물류 센터 이전", team: "운영 팀", due: "2026-12-31" },
  { id: "portal", name: "공급사 포털 개편", team: "디자인 팀", due: "2027-01-15" },
  { id: "audit", name: "재고 실사", team: "자재 팀", due: "2027-01-29" },
];

export function TableLinkExample() {
  return (
    <Table scrollLabel="프로젝트 목록" style={{ minWidth: 420 }}>
      <TableHeader>
        <TableRow>
          <TableHeaderCell scope="col">프로젝트</TableHeaderCell>
          <TableHeaderCell scope="col">담당</TableHeaderCell>
          <TableHeaderCell scope="col">마감일</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {projects.map((project) => (
          <TableRow key={project.id}>
            <TableCell>
              <Link href={`#/patterns/project-list?project=${project.id}`} underline="hover">
                {project.name}
              </Link>
            </TableCell>
            <TableCell>{project.team}</TableCell>
            <TableCell>{project.due}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
