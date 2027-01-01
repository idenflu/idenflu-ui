import * as React from "react";
import {
  Button, Checkbox, Chip, LineChart, Segmented, Select, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow, TextField, type ChipColor,
} from "@idenflu/idf-ui-react";
import { SearchIcon, TrendingDownIcon, TrendingUpIcon } from "@idenflu/idf-ui-react/icons";

type Status = "ready" | "shipping" | "done" | "canceled";
type Order = { id: string; customer: string; product: string; amount: number; status: Status };

const statuses: Record<Status, { label: string; color: ChipColor }> = {
  ready: { label: "출고 준비", color: "neutral" },
  shipping: { label: "배송 중", color: "info" },
  done: { label: "배송 완료", color: "success" },
  canceled: { label: "취소", color: "danger" },
};
const statusOptions = [
  { value: "all", label: "전체 상태" },
  ...Object.entries(statuses).map(([value, { label }]) => ({ value, label })),
];
const initialOrders: readonly Order[] = [
  { id: "O-26118", customer: "문구상점 온유", product: "백열 북스탠드 외 1종", amount: 128000, status: "ready" },
  { id: "O-26117", customer: "김하늘", product: "원목 독서대", amount: 46000, status: "ready" },
  { id: "O-26116", customer: "한결제작소", product: "필기용 노트 3권 외 4종", amount: 312500, status: "shipping" },
  { id: "O-26115", customer: "박서준", product: "무선 충전 독서등", amount: 175000, status: "canceled" },
  { id: "O-26114", customer: "다온상사", product: "리넨 북커버 12개", amount: 216000, status: "done" },
];

// Daily sales (10,000 won) and orders of the last four weeks and of the four weeks before them.
// The metrics are added up from the same days the chart draws.
const sales = [172, 168, 181, 190, 226, 251, 214, 178, 170, 186, 197, 233, 262, 219, 181, 176, 192, 201, 240, 271, 228, 189, 183, 198, 214, 252, 286, 241];
const previousSales = [165, 160, 170, 182, 214, 236, 205, 168, 166, 175, 184, 219, 243, 209, 171, 169, 180, 188, 224, 249, 213, 176, 172, 184, 193, 229, 254, 218];
const counts = [42, 40, 42, 43, 49, 61, 51, 41, 38, 41, 48, 55, 60, 49, 40, 43, 45, 46, 54, 59, 56, 45, 42, 44, 47, 61, 68, 56];
const previousCounts = [41, 39, 40, 42, 53, 57, 48, 39, 41, 42, 43, 50, 60, 50, 40, 39, 44, 45, 53, 57, 53, 42, 40, 42, 48, 55, 60, 50];
const days = sales.map((amount, index) => {
  const date = new Date(2027, 0, 1 - (sales.length - 1 - index));
  return { day: `${date.getMonth() + 1}/${date.getDate()}`, amount, previous: previousSales[index] };
});

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);
const number = (value: number) => value.toLocaleString("ko-KR");

/** States the direction in words, so it does not depend on the arrow or its color. */
function Metric({ label, value, previous, unit }: { label: string; value: number; previous: number; unit: string }) {
  const change = Math.round(((value - previous) / previous) * 1000) / 10;
  const up = change >= 0;
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <strong>{number(Math.round(value))}<small>{unit}</small></strong>
        <span data-up={up || undefined}>{up ? <TrendingUpIcon size={16} /> : <TrendingDownIcon size={16} />}{Math.abs(change)}% {up ? "증가" : "감소"}</span>
      </dd>
    </div>
  );
}

function PeriodSummary({ period }: { period: number }) {
  const [amount, previousAmount, count, previousCount] = [sales, previousSales, counts, previousCounts].map((values) => sum(values.slice(-period)));
  return (
    <div className="overview-window-summary">
      <dl>
        <Metric label="매출" value={amount} previous={previousAmount} unit="만원" />
        <Metric label="주문" value={count} previous={previousCount} unit="건" />
        <Metric label="주문당 금액" value={(amount * 10000) / count} previous={(previousAmount * 10000) / previousCount} unit="원" />
      </dl>
      <LineChart label="일별 매출 추이" data={days.slice(-period)} categoryKey="day" height={228} legend="top" domain="auto" emphasizedKey="amount"
        series={[{ key: "amount", label: "이번 기간" }, { key: "previous", label: "이전 기간", dash: "dashed" }]}
        formatValue={(value) => `${number(value)}만원`} formatTick={(value) => `${number(value)}만`} />
    </div>
  );
}

/** Names the conditions that left nothing, so the reader knows what to change. */
function emptyReason(query: string, status: string) {
  const conditions = [
    query && `‘${query}’ 검색어`,
    status !== "all" && `‘${statuses[status as Status].label}’ 상태`,
  ].filter(Boolean);
  return `${conditions.join("와 ")}에 맞는 주문이 없습니다.`;
}

function Orders() {
  const [orders, setOrders] = React.useState(initialOrders);
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState("all");
  const [selected, setSelected] = React.useState<readonly string[]>(["O-26118"]);
  const [message, setMessage] = React.useState("");
  const search = React.useRef<HTMLInputElement>(null);

  const words = query.trim().toLowerCase();
  const shown = orders.filter((order) => (status === "all" || order.status === status)
    && [order.id, order.customer, order.product].some((value) => value.toLowerCase().includes(words)));
  // Orders hidden by the conditions are never shipped along with the visible ones.
  const chosen = shown.filter((order) => selected.includes(order.id)).map((order) => order.id);

  const ship = () => {
    if (!chosen.length) {
      setMessage("출고할 주문을 먼저 고르세요.");
      return;
    }
    setOrders((items) => items.map((order) => (chosen.includes(order.id) ? { ...order, status: "shipping" } : order)));
    setSelected((ids) => ids.filter((id) => !chosen.includes(id)));
    setMessage(`${chosen.length}건을 출고했습니다.`);
  };
  const clear = () => {
    setQuery("");
    setStatus("all");
    setMessage("");
    search.current?.focus();
  };

  return (
    <>
      <div className="overview-window-filter">
        <TextField ref={search} label="주문 검색" hideLabel type="search" autoComplete="off" placeholder="주문 번호, 고객, 상품" prefix={<SearchIcon size={18} />} prefixDecorative
          value={query} onChange={(event) => { setQuery(event.target.value); setMessage(""); }} />
        <Select label="주문 상태" hideLabel value={status} options={statusOptions} onValueChange={(value) => { setStatus(value); setMessage(""); }} />
        <span role="status">{message || `${shown.length}건`}</span>
        {/* Stays enabled without a selection: a disabled button would drop the focus right after shipping. */}
        <Button onClick={ship}>{chosen.length ? `${chosen.length}건 출고` : "출고"}</Button>
      </div>
      <Table aria-label="주문 목록" scrollLabel="주문 목록">
        <TableHeader>
          <TableRow>
            <TableHeaderCell scope="col" className="overview-order-check"><span className="sr-only">선택</span></TableHeaderCell>
            <TableHeaderCell scope="col">주문</TableHeaderCell>
            <TableHeaderCell scope="col" className="overview-order-wide">고객</TableHeaderCell>
            <TableHeaderCell scope="col" className="overview-order-wide">상품</TableHeaderCell>
            <TableHeaderCell scope="col">상태</TableHeaderCell>
            <TableHeaderCell scope="col" className="overview-order-amount">금액</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((order) => (
            <TableRow key={order.id} data-selected={chosen.includes(order.id) ? "true" : undefined}>
              <TableCell className="overview-order-check">
                <Checkbox label={`${order.id} 선택`} hideLabel disabled={order.status !== "ready"} checked={chosen.includes(order.id)}
                  onChange={(event) => {
                    const { checked } = event.target;
                    setSelected((ids) => (checked ? [...ids, order.id] : ids.filter((id) => id !== order.id)));
                    setMessage("");
                  }} />
              </TableCell>
              <TableCell className="overview-order-name">
                {order.id}
                {/* Replaces the two columns on a narrow screen. Only one of them is displayed. */}
                <span className="overview-order-narrow">{order.customer}<br />{order.product}</span>
              </TableCell>
              <TableCell className="overview-order-wide">{order.customer}</TableCell>
              <TableCell className="overview-order-wide">{order.product}</TableCell>
              <TableCell className="overview-order-status"><Chip color={statuses[order.status].color}>{statuses[order.status].label}</Chip></TableCell>
              <TableCell className="overview-order-amount">{number(order.amount)}원</TableCell>
            </TableRow>
          ))}
          {!shown.length && (
            <TableRow>
              <TableCell colSpan={6} className="overview-order-empty">
                <p>{emptyReason(query.trim(), status)}</p>
                <Button size="sm" variant="outline" color="secondary" onClick={clear}>조건 지우기</Button>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </>
  );
}

/** The working order screen of the overview. Loaded on its own by live-screen.tsx. */
export function OrderScreen() {
  const [period, setPeriod] = React.useState("7");
  return (
    <div className="overview-window">
      <div className="overview-window-head">
        <h3>주문 현황</h3>
        <span>2027년 1월 1일 기준 · 이전 기간과 비교</span>
        <Segmented size="sm" label="조회 기간" value={period} onValueChange={setPeriod}
          options={[{ value: "7", label: "최근 7일" }, { value: "28", label: "최근 4주" }]} />
      </div>
      <PeriodSummary period={Number(period)} />
      <Orders />
    </div>
  );
}
