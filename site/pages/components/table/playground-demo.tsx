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
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";
import { sizes } from "../control-sizes";

export type TablePlaygroundValues = {
  size: NonNullable<TableProps["size"]>;
  /** Pixels as text, because the editor's choices are strings. none leaves maxHeight out. */
  maxHeight: "none" | "200" | "320";
  showColumnDividers: boolean;
  showSideBorders: boolean;
};

export const tablePlaygroundDefaults: TablePlaygroundValues = {
  size: "md",
  maxHeight: "none",
  showColumnDividers: false,
  showSideBorders: false,
};

export const tablePlaygroundControls: readonly PlaygroundControl<TablePlaygroundValues>[] = [
  { name: "size", options: sizes.map((value) => ({ value })) },
  { name: "maxHeight", options: [{ value: "none", label: "제한 없음" }, { value: "200" }, { value: "320" }] },
  { name: "showColumnDividers" },
  { name: "showSideBorders" },
];

/** Props that differ from the defaults, in the order the copied code writes them. */
export function tablePlaygroundProps(values: TablePlaygroundValues) {
  return {
    size: values.size === tablePlaygroundDefaults.size ? undefined : values.size,
    maxHeight: values.maxHeight === "none" ? undefined : Number(values.maxHeight),
    showColumnDividers: values.showColumnDividers || undefined,
    showSideBorders: values.showSideBorders || undefined,
  };
}

// The copied code writes the same rows.
const branches = [
  { name: "강남점", manager: "김민수", orders: 128, sales: 3840 },
  { name: "광화문점", manager: "이서연", orders: 96, sales: 2910 },
  { name: "판교점", manager: "박지훈", orders: 142, sales: 4260 },
  { name: "수원점", manager: "정수빈", orders: 73, sales: 1980 },
  { name: "대전점", manager: "최유진", orders: 65, sales: 1720 },
  { name: "대구점", manager: "한지우", orders: 81, sales: 2240 },
  { name: "부산점", manager: "오하늘", orders: 117, sales: 3390 },
  { name: "광주점", manager: "윤서준", orders: 58, sales: 1540 },
];

/** The preview. tablePlaygroundCode writes the same component for the same values. */
export function TablePlaygroundExample({ values }: { values: TablePlaygroundValues }) {
  return (
    <Box width="100%" minWidth={0}>
      <Table scrollLabel="지점별 매출" {...tablePlaygroundProps(values)} style={{ minWidth: 520 }}>
        <TableHeader>
          <TableRow>
            <TableHeaderCell scope="col">지점</TableHeaderCell>
            <TableHeaderCell scope="col">담당자</TableHeaderCell>
            <TableHeaderCell scope="col">주문</TableHeaderCell>
            <TableHeaderCell scope="col">매출(만 원)</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {branches.map((branch) => (
            <TableRow key={branch.name}>
              <TableCell>{branch.name}</TableCell>
              <TableCell>{branch.manager}</TableCell>
              <TableCell>{branch.orders}</TableCell>
              <TableCell>{branch.sales.toLocaleString("ko-KR")}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function tablePlaygroundCode(values: TablePlaygroundValues) {
  return [
    "import { Box, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from '@idenflu/idf-ui-react';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "const branches = [",
    ...branches.map(
      ({ name, manager, orders, sales }) =>
        `  { name: '${name}', manager: '${manager}', orders: ${orders}, sales: ${sales} },`,
    ),
    "];",
    "",
    "export function TableExample() {",
    "  return (",
    '    <Box width="100%" minWidth={0}>',
    `      <Table scrollLabel="지점별 매출"${jsxAttributes(tablePlaygroundProps(values))} style={{ minWidth: 520 }}>`,
    "        <TableHeader>",
    "          <TableRow>",
    '            <TableHeaderCell scope="col">지점</TableHeaderCell>',
    '            <TableHeaderCell scope="col">담당자</TableHeaderCell>',
    '            <TableHeaderCell scope="col">주문</TableHeaderCell>',
    '            <TableHeaderCell scope="col">매출(만 원)</TableHeaderCell>',
    "          </TableRow>",
    "        </TableHeader>",
    "        <TableBody>",
    "          {branches.map((branch) => (",
    "            <TableRow key={branch.name}>",
    "              <TableCell>{branch.name}</TableCell>",
    "              <TableCell>{branch.manager}</TableCell>",
    "              <TableCell>{branch.orders}</TableCell>",
    "              <TableCell>{branch.sales.toLocaleString('ko-KR')}</TableCell>",
    "            </TableRow>",
    "          ))}",
    "        </TableBody>",
    "      </Table>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function TablePlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="table-playground"
      numbered={false}
      title="Table 조합 편집기"
      description="size로 셀 여백을, maxHeight로 표의 최대 높이(px)를 바꿉니다. showColumnDividers와 showSideBorders로 열 구분선과 좌우 외곽선을 표시합니다. 높이를 제한하면 헤더를 고정한 채 본문을 스크롤하고, 예제 영역이 표보다 좁으면 표 안에서 가로로 스크롤합니다."
    >
      <PropsPlayground
        label="Table"
        controls={tablePlaygroundControls}
        defaults={tablePlaygroundDefaults}
        code={tablePlaygroundCode}
      >
        {(values) => <TablePlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
