import * as React from "react";
import { Box, Button, Chip, DataGrid, type DataGridColumn } from "@idenflu/idf-ui-react";

type Order = {
  id: string; customer: string; status: "접수" | "배송 중" | "완료";
  amount: number; manager: string; due: string;
};

const colors = { "접수": "neutral", "배송 중": "info", "완료": "success" } as const;
const money = new Intl.NumberFormat("ko-KR");

const rows: Order[] = [
  { id: "SO-1042", customer: "한빛상사", status: "배송 중", amount: 1250000, manager: "김민수", due: "2026-12-28" },
  { id: "SO-1043", customer: "대원물산 물류센터", status: "접수", amount: 98000, manager: "이서연", due: "2026-12-30" },
  { id: "SO-1044", customer: "새길유통", status: "완료", amount: 3480000, manager: "박지훈", due: "2026-12-22" },
  { id: "SO-1045", customer: "미래전자", status: "접수", amount: 560000, manager: "김민수", due: "2027-01-05" },
];

export function OrderGrid() {
  const [notice, setNotice] = React.useState("");
  const columns: DataGridColumn<Order>[] = [
    { id: "customer", header: "거래처", accessor: (row) => row.customer, flex: 1, minWidth: 180,
      filter: "text", card: "title" },
    { id: "status", header: "상태", accessor: (row) => row.status, width: 120, card: "aside",
      cell: (row) => <Chip color={colors[row.status]}>{row.status}</Chip>,
      filter: "select", filterOptions: Object.keys(colors).map((value) => ({ value, label: value })) },
    // card를 지정하지 않은 열은 카드에서 열 제목과 값으로 표시합니다.
    { id: "amount", header: "금액", accessor: (row) => row.amount, width: 140, align: "end",
      cell: (row) => `${money.format(row.amount)}원` },
    { id: "manager", header: "담당자", accessor: (row) => row.manager, width: 120, card: "hidden" },
    { id: "due", header: "납기", accessor: (row) => row.due, width: 130 },
    { id: "action", header: "작업", accessor: () => null, width: 110, sortable: false, card: "action",
      cell: (row) => (
        <Button size="sm" variant="outline" color="secondary" aria-label={`${row.customer} 배송 조회`}
          onClick={() => setNotice(`${row.id} 배송을 조회합니다.`)}>
          배송 조회
        </Button>
      ) },
  ];

  return (
    <Box display="grid" gap="var(--ids-space-03)" width="100%" minWidth={0}>
      <DataGrid
        label="주문"
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.customer}
        selectable
        // 그리드가 600px보다 좁으면 카드로 표시합니다.
        cardBreakpoint={600}
      />
      <p role="status">{notice}</p>
    </Box>
  );
}
