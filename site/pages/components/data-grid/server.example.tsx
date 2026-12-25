import { useEffect, useState } from "react";
import { Button, Checkbox, DataGrid, type DataGridColumn, type DataGridServerRequest } from "@idenflu/idf-ui-react";

type Order = { id: string; partner: string; status: string; amount: number };
type OrderPage = { rows: Order[]; rowCount: number };

const statuses = ["접수", "생산 중", "출고"];
const columns: DataGridColumn<Order>[] = [
  { id: "id", header: "주문 번호", accessor: (row) => row.id, width: 140 },
  { id: "partner", header: "거래처", accessor: (row) => row.partner, flex: 1, minWidth: 140 },
  { id: "status", header: "상태", accessor: (row) => row.status, width: 140, filter: "select", filterOptions: statuses.map((value) => ({ value, label: value })) },
  { id: "amount", header: "금액", accessor: (row) => row.amount, width: 140, align: "end", cell: (row) => `${row.amount.toLocaleString("ko-KR")}원` },
];
const firstRequest: DataGridServerRequest = { query: "", filters: {}, sortModel: [], page: 3, pageSize: 10 };

/** 화면에서 확인할 수 있는 모의 서버입니다. 실제 앱에서는 두 함수를 API 호출로 바꾸세요. */
function createOrderServer() {
  let orders: Order[] = Array.from({ length: 247 }, (_, index) => ({
    id: `PO-${String(index + 1).padStart(3, "0")}`,
    partner: ["한빛상사", "서해물류", "대성정밀", "한울전자"][index % 4],
    status: statuses[index % 3],
    amount: ((index * 37) % 90 + 10) * 10000,
  }));
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  return {
    failNext: false,
    async list({ query, filters, sortModel, page, pageSize }: DataGridServerRequest): Promise<OrderPage> {
      const fail = this.failNext;
      this.failNext = false;
      // 한 글자 검색은 늦게 응답해 뒤에 보낸 요청보다 나중에 도착합니다.
      await wait(query.trim().length === 1 ? 1500 : 300);
      if (fail) throw new Error("조회 실패");
      const matching = orders.filter((order) =>
        `${order.id} ${order.partner}`.includes(query.trim()) && (!filters.status || order.status === filters.status));
      matching.sort((a, b) => {
        for (const { columnId, direction } of sortModel) {
          const key = columnId as keyof Order;
          const order = a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0;
          if (order) return direction === "asc" ? order : -order;
        }
        return 0;
      });
      return { rows: matching.slice((page - 1) * pageSize, page * pageSize), rowCount: matching.length };
    },
    /** 화면에 없는 행도 받을 수 있으므로 삭제할 수 있는지 서버가 다시 확인합니다. */
    async remove(ids: readonly string[]) {
      await wait(300);
      const removed = orders.filter((order) => ids.includes(order.id) && order.status !== "출고").map((order) => order.id);
      orders = orders.filter((order) => !removed.includes(order.id));
      return removed;
    },
  };
}

export default function OrderGrid() {
  const [server] = useState(createOrderServer);
  const [request, setRequest] = useState(firstRequest);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState({ rows: [] as Order[], rowCount: 0, failed: false, request: null as DataGridServerRequest | null, reload: 0 });
  const [selected, setSelected] = useState<string[]>([]);
  const [failNext, setFailNext] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [message, setMessage] = useState("");
  // 지금 조건의 응답이 오기 전까지 불러오는 중입니다.
  const loading = result.request !== request || result.reload !== reload;

  useEffect(() => {
    let current = true;
    server.list(request).then(
      (page) => { if (current) setResult({ ...page, failed: false, request, reload }); },
      () => { if (current) setResult((previous) => ({ ...previous, failed: true, request, reload })); },
    );
    setFailNext(false);
    // 조건이 바뀌면 이전 요청의 응답과 오류를 버립니다.
    return () => { current = false; };
  }, [server, request, reload]);

  const removeSelected = async () => {
    setRemoving(true);
    const removed = await server.remove(selected);
    setSelected((ids) => ids.filter((id) => !removed.includes(id)));
    setMessage(`${removed.length}건을 삭제했습니다.${removed.length < selected.length ? ` 출고한 주문 ${selected.length - removed.length}건은 삭제할 수 없습니다.` : ""}`);
    setRemoving(false);
    setReload((value) => value + 1);
  };

  return (
    <>
      <Checkbox label="다음 조회 실패" checked={failNext} onChange={(event) => {
        server.failNext = event.target.checked;
        setFailNext(event.target.checked);
      }} />
      <DataGrid
        label="주문 목록"
        rows={result.rows}
        server={{ request, rowCount: result.rowCount, onRequestChange: setRequest }}
        columns={columns}
        getRowId={(row) => row.id}
        loading={loading}
        error={result.failed ? "주문을 조회하지 못했습니다." : undefined}
        onRetry={() => setReload((value) => value + 1)}
        selectable
        selectedRowIds={selected}
        onSelectedRowIdsChange={setSelected}
        selectionActions={<Button size="sm" variant="outline" color="danger" loading={removing} onClick={removeSelected}>선택 삭제</Button>}
        exportable
      />
      <p role="status">{message}</p>
    </>
  );
}
