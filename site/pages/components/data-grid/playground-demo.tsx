import * as React from "react";
import { Box, DataGrid, type DataGridColumn } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { DeferredExample } from "../../../components/DeferredExample";
import {
  PropsPlayground,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";

export type DataGridPlaygroundValues = {
  /** Set on every column; the grid itself has no such prop. */
  sortable: boolean;
  pagination: boolean;
  showColumnDividers: boolean;
  showSideBorders: boolean;
};

// A column is sortable and the grid has pages unless they are set to false.
export const dataGridPlaygroundDefaults: DataGridPlaygroundValues = {
  sortable: true,
  pagination: true,
  showColumnDividers: false,
  showSideBorders: false,
};

export const dataGridPlaygroundControls: readonly PlaygroundControl<DataGridPlaygroundValues>[] = [
  { name: "sortable", label: "열 정렬 허용" },
  { name: "pagination", label: "페이지 나누기" },
  { name: "showColumnDividers", label: "열 구분선" },
  { name: "showSideBorders", label: "좌우 외곽선" },
];

type Order = { id: string; product: string; customer: string; quantity: number };

// The copied code writes the same rows and columns.
const orders: Order[] = [
  { id: "ORD-01", product: "무선 키보드", customer: "김민수", quantity: 12 },
  { id: "ORD-02", product: "모니터 받침대", customer: "이서연", quantity: 5 },
  { id: "ORD-03", product: "노트북 거치대", customer: "박지훈", quantity: 24 },
  { id: "ORD-04", product: "사무용 의자", customer: "정수빈", quantity: 3 },
  { id: "ORD-05", product: "화상 카메라", customer: "최유진", quantity: 18 },
  { id: "ORD-06", product: "책상 조명", customer: "한지우", quantity: 9 },
  { id: "ORD-07", product: "회의용 스피커", customer: "오하늘", quantity: 2 },
  { id: "ORD-08", product: "충전 케이블", customer: "윤서준", quantity: 40 },
  { id: "ORD-09", product: "문서 보관함", customer: "강다은", quantity: 7 },
  { id: "ORD-10", product: "화이트보드", customer: "임도윤", quantity: 1 },
  { id: "ORD-11", product: "멀티탭", customer: "송지아", quantity: 31 },
  { id: "ORD-12", product: "마우스 패드", customer: "조은우", quantity: 26 },
];

const columns = [
  { id: "product", header: "상품", accessor: (row: Order) => row.product, width: 200 },
  { id: "customer", header: "주문자", accessor: (row: Order) => row.customer, width: 140 },
  { id: "quantity", header: "수량", accessor: (row: Order) => row.quantity, width: 120, align: "end" },
] satisfies DataGridColumn<Order>[];
const fixedOrderColumns: DataGridColumn<Order>[] = columns.map((column) => ({ ...column, sortable: false }));

/** The preview. dataGridPlaygroundCode writes the same component for the same values. */
export function DataGridPlaygroundExample({ values }: { values: DataGridPlaygroundValues }) {
  return (
    <Box width="100%" minWidth={0}>
      <DataGrid
        label="최근 주문"
        rows={orders}
        columns={values.sortable ? columns : fixedOrderColumns}
        getRowId={(row) => row.id}
        searchable={false}
        showColumnVisibility={false}
        maxHeight={320}
        showColumnDividers={values.showColumnDividers}
        showSideBorders={values.showSideBorders}
        {...(values.pagination ? { defaultPageSize: 5, pageSizeOptions: [5, 10] } : { pagination: false })}
      />
    </Box>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function dataGridPlaygroundCode(values: DataGridPlaygroundValues) {
  return [
    "import { Box, DataGrid, type DataGridColumn } from '@idenflu/idf-ui-react';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "type Order = { id: string; product: string; customer: string; quantity: number };",
    "",
    "const orders: Order[] = [",
    ...orders.map(
      ({ id, product, customer, quantity }) =>
        `  { id: '${id}', product: '${product}', customer: '${customer}', quantity: ${quantity} },`,
    ),
    "];",
    "",
    "const columns: DataGridColumn<Order>[] = [",
    ...columns.map((column) => {
      const align = "align" in column ? `, align: '${column.align}'` : "";
      const sortable = values.sortable ? "" : ", sortable: false";
      return `  { id: '${column.id}', header: '${column.header}', accessor: (row) => row.${column.id}, width: ${column.width}${align}${sortable} },`;
    }),
    "];",
    "",
    "export function DataGridExample() {",
    "  return (",
    '    <Box width="100%" minWidth={0}>',
    "      <DataGrid",
    '        label="최근 주문"',
    "        rows={orders}",
    "        columns={columns}",
    "        getRowId={(row) => row.id}",
    "        searchable={false}",
    "        showColumnVisibility={false}",
    "        maxHeight={320}",
    ...(values.showColumnDividers ? ["        showColumnDividers"] : []),
    ...(values.showSideBorders ? ["        showSideBorders"] : []),
    ...(values.pagination
      ? ["        defaultPageSize={5}", "        pageSizeOptions={[5, 10]}"]
      : ["        pagination={false}"]),
    "      />",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function DataGridPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="data-grid-playground"
      numbered={false}
      title="DataGrid 조합 편집기"
      description="열 정렬 허용은 모든 열의 sortable을, 페이지 나누기는 pagination을 바꿉니다. 열 구분선과 좌우 외곽선은 showColumnDividers와 showSideBorders입니다. 정렬을 켜면 열 제목을 눌러 순서를 바꾸고, 페이지 나누기를 끄면 모든 행을 표 안에서 스크롤합니다. 코드 직접 수정을 누르면 행이나 열을 바꿔 볼 수 있습니다."
    >
      <DeferredExample height={760}>
        <PropsPlayground
          label="DataGrid"
          minPreviewWidth={224}
          controls={dataGridPlaygroundControls}
          defaults={dataGridPlaygroundDefaults}
          code={dataGridPlaygroundCode}
          editable
        >
          {(values) => <DataGridPlaygroundExample values={values} />}
        </PropsPlayground>
      </DeferredExample>
    </Section>
  );
}
