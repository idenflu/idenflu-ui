import * as React from "react";
import {
  Box, Caption, Chip, Heading, Table, TableBody, TableCell, TableFooter, TableHeader, TableHeaderCell, TableRow,
  type ChipColor,
} from "@idenflu/idf-ui-react";

type OrderItem = { code: string; name: string; quantity: number; price: number };
type Order = { id: string; partner: string; date: string; status: string; items: OrderItem[] };

const orders: Order[] = [
  { id: "SO-2611-014", partner: "한빛물산", date: "2026-11-18", status: "출고 준비", items: [
    { code: "CV-120", name: "벨트 컨베이어 1.2m", quantity: 4, price: 1250000 },
    { code: "SN-011", name: "광전 센서", quantity: 12, price: 48000 },
    { code: "CB-030", name: "제어 케이블 3m", quantity: 20, price: 9500 },
  ] },
  { id: "SO-2611-013", partner: "서진로지스", date: "2026-11-17", status: "출고 완료", items: [
    { code: "RL-060", name: "롤러 600mm", quantity: 48, price: 32000 },
    { code: "BR-020", name: "고정 브래킷", quantity: 96, price: 4500 },
  ] },
  { id: "SO-2611-012", partner: "대성오토메이션", date: "2026-11-16", status: "접수", items: [
    { code: "MT-400", name: "감속 모터 0.4kW", quantity: 6, price: 385000 },
    { code: "IV-010", name: "인버터", quantity: 6, price: 264000 },
    { code: "EM-001", name: "비상 정지 스위치", quantity: 6, price: 27000 },
    { code: "CB-050", name: "제어 케이블 5m", quantity: 12, price: 14000 },
  ] },
  { id: "SO-2611-011", partner: "미래유통", date: "2026-11-14", status: "출고 완료", items: [
    { code: "PL-110", name: "플라스틱 팔레트", quantity: 150, price: 21000 },
  ] },
  { id: "SO-2611-010", partner: "청우산업", date: "2026-11-13", status: "접수", items: [
    { code: "CV-240", name: "벨트 컨베이어 2.4m", quantity: 2, price: 2180000 },
    { code: "SN-011", name: "광전 센서", quantity: 4, price: 48000 },
  ] },
];

const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;
const amount = (items: OrderItem[]) => items.reduce((sum, item) => sum + item.quantity * item.price, 0);
const statusColor = (status: string): ChipColor =>
  status === "출고 완료" ? "success" : status === "접수" ? "neutral" : "info";

const numberStyle: React.CSSProperties = { textAlign: "end", whiteSpace: "nowrap" };
const orderButtonStyle: React.CSSProperties = {
  padding: 0, border: 0, background: "transparent", color: "var(--ids-text-accent)", font: "inherit",
  whiteSpace: "nowrap", textDecoration: "underline", textUnderlineOffset: 2, cursor: "pointer",
};

export function OrderItemsDemo() {
  // The lower panel follows the order ID, so sorting or refreshing the list keeps the selection.
  const [selectedId, setSelectedId] = React.useState(orders[0].id);
  const listTitle = React.useId();
  const itemsTitle = React.useId();
  const selected = orders.find((order) => order.id === selectedId) ?? orders[0];

  return (
    <Box display="grid" gap="var(--ids-space-06)" minWidth={0} color="var(--ids-text)">
      <Box as="section" aria-labelledby={listTitle} display="grid" gap="var(--ids-space-03)" minWidth={0}>
        <Box display="flex" flexWrap="wrap" alignItems="baseline" justifyContent="space-between" gap="var(--ids-space-01) var(--ids-space-04)">
          <Heading as="h3" size="sm" id={listTitle} style={{ margin: 0 }}>주문 목록</Heading>
          <Caption>주문 번호를 누르면 아래에 품목이 표시됩니다.</Caption>
        </Box>
        {/* The list scrolls inside its own height, so the items stay in view below it. */}
        <Table interactive maxHeight={260} scrollLabel="주문 목록 표" style={{ minWidth: 620 }}>
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">주문 번호</TableHeaderCell>
              <TableHeaderCell scope="col">거래처</TableHeaderCell>
              <TableHeaderCell scope="col">주문일</TableHeaderCell>
              <TableHeaderCell scope="col">상태</TableHeaderCell>
              <TableHeaderCell scope="col" style={numberStyle}>주문 금액</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              // The button serves the keyboard; the rest of the row is a larger pointer target.
              <TableRow key={order.id} data-selected={order.id === selectedId || undefined}
                style={{ cursor: "pointer" }} onClick={() => setSelectedId(order.id)}>
                <TableHeaderCell scope="row">
                  <button type="button" style={orderButtonStyle} aria-pressed={order.id === selectedId}>{order.id}</button>
                </TableHeaderCell>
                <TableCell>{order.partner}</TableCell>
                <TableCell style={{ whiteSpace: "nowrap" }}>{order.date}</TableCell>
                <TableCell><Chip color={statusColor(order.status)}>{order.status}</Chip></TableCell>
                <TableCell style={numberStyle}>{won(amount(order.items))}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>

      <Box as="section" aria-labelledby={itemsTitle} display="grid" gap="var(--ids-space-03)" minWidth={0}>
        <Box display="flex" flexWrap="wrap" alignItems="baseline" justifyContent="space-between" gap="var(--ids-space-01) var(--ids-space-04)">
          <Heading as="h3" size="sm" id={itemsTitle} style={{ margin: 0 }}>주문 품목</Heading>
          <Caption role="status">{selected.id} · {selected.partner} · 품목 {selected.items.length}종</Caption>
        </Box>
        <Table scrollLabel="주문 품목 표" style={{ minWidth: 560 }}>
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">품목 코드</TableHeaderCell>
              <TableHeaderCell scope="col">품목명</TableHeaderCell>
              <TableHeaderCell scope="col" style={numberStyle}>수량</TableHeaderCell>
              <TableHeaderCell scope="col" style={numberStyle}>단가</TableHeaderCell>
              <TableHeaderCell scope="col" style={numberStyle}>금액</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {selected.items.map((item) => (
              <TableRow key={item.code}>
                <TableCell style={{ whiteSpace: "nowrap" }}>{item.code}</TableCell>
                <TableHeaderCell scope="row">{item.name}</TableHeaderCell>
                <TableCell style={numberStyle}>{item.quantity.toLocaleString("ko-KR")}</TableCell>
                <TableCell style={numberStyle}>{won(item.price)}</TableCell>
                <TableCell style={numberStyle}>{won(item.quantity * item.price)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableHeaderCell scope="row" colSpan={4}>합계</TableHeaderCell>
              <TableCell style={numberStyle}>{won(amount(selected.items))}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </Box>
    </Box>
  );
}
