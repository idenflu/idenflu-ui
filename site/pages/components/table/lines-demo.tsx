import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  type TableProps,
} from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const projects = [
  { name: "디자인 시스템 v2", owner: "김민수", progress: 72, budget: 1250000 },
  { name: "모바일 앱 온보딩", owner: "이서연", progress: 90, budget: 860000 },
  { name: "파트너 포털", owner: "박지훈", progress: 48, budget: 0 },
];

type Lines = Pick<TableProps, "showColumnDividers" | "showSideBorders">;

const combinations: readonly { title: string; use: string; lines: Lines }[] = [
  { title: "기본", use: "일반 조회 목록", lines: {} },
  { title: "열 구분선만", use: "카드 안에서 숫자 대조", lines: { showColumnDividers: true } },
  { title: "좌우 외곽선만", use: "양옆을 닫은 독립 표", lines: { showSideBorders: true } },
  { title: "두 옵션 모두", use: "셀 단위 정산과 편집", lines: { showColumnDividers: true, showSideBorders: true } },
];

const numeric = { textAlign: "end", whiteSpace: "nowrap" } as const;

export function TableLinesDemo() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="table-lines"
      numbered={false}
      title="열 구분선과 좌우 외곽선"
      description="showColumnDividers는 본문의 이웃한 열 사이에, showSideBorders는 표의 왼쪽과 오른쪽 가장자리에 세로선을 표시합니다. 두 속성의 기본값은 false이며 따로 켤 수 있습니다."
    >
      <ExampleFrame language="tsx" label="열 구분선과 좌우 외곽선 예제 코드" code={linesUsage}>
        <Box
          display="grid"
          gap="var(--ids-space-06)"
          gridTemplateColumns="repeat(auto-fit, minmax(min(100%, 440px), 1fr))"
        >
          {combinations.map(({ title, use, lines }) => (
            <Box key={title} minWidth={0}>
              <p className="site-caption">
                <strong>{title}</strong> · {use}
              </p>
              <Box mt="var(--ids-space-02)">
                <Table scrollLabel={`${title} 프로젝트 예산`} {...lines}>
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell scope="col">프로젝트</TableHeaderCell>
                      <TableHeaderCell scope="col">담당자</TableHeaderCell>
                      <TableHeaderCell scope="col" style={numeric}>진행률</TableHeaderCell>
                      <TableHeaderCell scope="col" style={numeric}>예산</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {projects.map((project) => (
                      <TableRow key={project.name}>
                        <TableCell>{project.name}</TableCell>
                        <TableCell>{project.owner}</TableCell>
                        <TableCell style={numeric}>{project.progress}%</TableCell>
                        <TableCell style={numeric}>{project.budget.toLocaleString("ko-KR")}원</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            </Box>
          ))}
        </Box>
      </ExampleFrame>
      <ul>
        <li>
          어느 조합에서도 위아래 경계와 행 구분선은 남고, 행 높이와 열 너비는 바뀌지 않습니다.
        </li>
        <li>
          좌우 외곽선을 항상 표시하던 이전 모양을 유지하려면 Table에 showSideBorders만 지정합니다.
        </li>
        <li>
          TableContainer로 감싸거나 maxHeight, fillHeight를 사용해도 Table에 지정합니다. 외곽선은 한 번만
          그리며 가로로 스크롤해도 양 끝에 남습니다.
        </li>
        <li>
          테두리가 있는 카드에 여백 없이 넣을 때는 showSideBorders를 켜지 않아야 양옆 선이 겹치지 않습니다.
        </li>
      </ul>
    </Section>
  );
}

const linesUsage = `// 기본: 세로선 없이 위아래 경계와 행 구분선만 표시합니다.
<Table scrollLabel="프로젝트 예산">{rows}</Table>

// 열 구분선만: 카드 안에서 숫자를 대조합니다.
<Table scrollLabel="프로젝트 예산" showColumnDividers>{rows}</Table>

// 좌우 외곽선만: 양옆을 닫던 이전 모양을 유지합니다.
<Table scrollLabel="프로젝트 예산" showSideBorders>{rows}</Table>

// 두 옵션 모두: 셀 단위로 정산하거나 편집합니다.
<Table scrollLabel="프로젝트 예산" showColumnDividers showSideBorders>{rows}</Table>`;
