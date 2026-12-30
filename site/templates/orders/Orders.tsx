import * as React from "react";
import { Alert, AlertDescription, AlertTitle, Button, Chip, DataGrid, Heading, Segmented, Select, useToast, type DataGridColumn } from "@idenflu/idf-ui-react";
import { won } from "../shared/format";
import { useFocusFallback, useMedia } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { OrdersApi, Shop } from "./api";
import { orderStatuses, type Order, type OrderStatus } from "./data";
import { productOf, statusColors, summaryOf, totalOf } from "./labels";
import { OrderDrawer } from "./OrderDrawer";
import { planShipping } from "./rules";

type Filter = OrderStatus | "all";
/** 메뉴를 옮겨도 이어지는 작업입니다. failed는 재고가 모자라 출고하지 못한 주문의 번호입니다. */
export type OrderWork = { filter: Filter; selected: string[]; failed: string[] };
export const emptyWork: OrderWork = { filter: "ready", selected: [], failed: [] };

export function Orders({ api, shop, work, onWorkChange, onChange, onOpenStock }: {
  api: OrdersApi;
  shop: Shop;
  work: OrderWork;
  onWorkChange: React.Dispatch<React.SetStateAction<OrderWork>>;
  onChange: (shop: Shop) => void;
  onOpenStock: () => void;
}) {
  const toast = useToast();
  const wide = useMedia("(min-width: 721px)");
  const [opened, setOpened] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState<"accept" | "ship" | null>(null);
  const [failure, setFailure] = React.useState("");
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading, opened !== null);

  const { orders, products } = shop;
  const { filter } = work;
  // 출고했거나 취소한 주문은 선택과 안내에서 빠집니다.
  const selected = work.selected.filter((id) => orders.some((order) => order.id === id && (order.status === "paid" || order.status === "ready")));
  const rows = filter === "all" ? orders : orders.filter((order) => order.status === filter);
  const filters = [["paid", orderStatuses.paid], ["ready", orderStatuses.ready], ["shipped", orderStatuses.shipped], ["cancelled", orderStatuses.cancelled], ["all", "전체"]]
    .map(([value, label]) => ({ value, label: `${label} ${value === "all" ? orders.length : orders.filter((order) => order.status === value).length}` }));
  const picked = (status: OrderStatus) => orders.filter((order) => order.status === status && selected.includes(order.id)).map((order) => order.id);
  const open = (next: string) => onWorkChange((current) => ({ ...current, filter: next as Filter, selected: [] }));
  /** 처리한 주문을 선택에서 뺍니다. 재고가 모자란 주문은 선택한 채로 두어 재고를 채운 뒤 바로 다시 처리합니다. */
  const settle = (ids: readonly string[], failed: readonly string[] = []) => onWorkChange((current) => ({
    ...current,
    selected: [...current.selected.filter((id) => !ids.includes(id)), ...failed],
    failed: [...current.failed.filter((id) => !ids.includes(id)), ...failed],
  }));

  const accept = async (ids: readonly string[]) => {
    onChange(await api.accept(ids));
    toast.show({ severity: "success", message: `주문 ${ids.length}건을 출고 준비로 넘겼습니다.` });
    settle(ids);
    keepFocus();
  };
  const ship = async (ids: readonly string[]) => {
    const result = await api.ship(ids);
    onChange(result.shop);
    settle(ids, result.failed);
    if (result.shipped.length) toast.show({ severity: "success", message: `주문 ${result.shipped.length}건을 출고했습니다.` });
    keepFocus();
  };
  const run = async (kind: "accept" | "ship") => {
    setPending(kind);
    setFailure("");
    try {
      await (kind === "accept" ? accept(picked("paid")) : ship(picked("ready")));
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setPending(null);
    }
  };

  const columns: DataGridColumn<Order>[] = [
    {
      id: "id", header: "주문", accessor: (row) => row.id, searchAccessor: (row) => `${row.id} ${row.customer}`, card: "title", minWidth: 170, flex: 1,
      cell: (row) => (
        <span>
          <button type="button" className="app-text-button" onClick={() => setOpened(row.id)}>{row.id}</button>
          <span className="app-sub">{row.customer}</span>
        </span>
      ),
    },
    {
      id: "status", header: "상태", accessor: (row) => orderStatuses[row.status], card: "aside", width: 120,
      cell: (row) => <Chip size="sm" color={statusColors[row.status]}>{orderStatuses[row.status]}</Chip>,
    },
    { id: "items", header: "상품", accessor: (row) => summaryOf(products, row.lines), minWidth: 200, flex: 2 },
    { id: "total", header: "금액", accessor: (row) => totalOf(products, row.lines), align: "end", minWidth: 120, flex: 1, cell: (row) => won(totalOf(products, row.lines)) },
    { id: "orderedAt", header: "주문 시각", accessor: (row) => row.orderedAt, minWidth: 160, flex: 1 },
  ];
  // 재고를 채우거나 다른 주문이 재고를 쓰면 부족한 수량도 달라지므로 볼 때마다 다시 계산합니다.
  const retry = planShipping(orders.filter((order) => work.failed.includes(order.id)), products);

  return (
    <section className="app-stack" aria-labelledby="ord-title">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="ord-title" ref={heading} tabIndex={-1}>
          {filter === "all" ? "전체 주문" : orderStatuses[filter]} {rows.length}건
        </Heading>
        {wide
          ? <Segmented label="주문 상태" size="sm" value={filter} onValueChange={open} options={filters} />
          : <div className="ord-filter"><Select label="주문 상태" hideLabel value={filter} onValueChange={open} options={filters} /></div>}
      </div>
      {failure && <Alert severity="danger" role="alert">{failure} 선택한 주문은 그대로 있습니다.</Alert>}
      {retry.short.length > 0 && (
        <Alert severity="warning" role="alert" action={<Button size="sm" variant="outline" color="secondary" onClick={onOpenStock}>부족한 재고 보기</Button>}>
          <AlertTitle>재고가 모자라 출고하지 못한 주문 {retry.short.length}건</AlertTitle>
          <AlertDescription>
            <ul className="app-plain-list">
              {retry.short.map((item) => (
                <li key={item.id}>
                  {item.id}: {item.shortages.map(({ product, lack }) => `${productOf(products, product).name} ${lack}개 부족`).join(", ")}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      {retry.ready.length > 0 && (
        <Alert severity="info" role="status">지금 재고로 다시 출고할 수 있는 주문 {retry.ready.length}건: {retry.ready.join(", ")}</Alert>
      )}
      <DataGrid key={filter} label="주문" rows={rows} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => `${row.id} ${row.customer}`}
        searchLabel="주문 번호나 주문자 검색" defaultSort={{ columnId: "orderedAt", direction: "desc" }} defaultPageSize={10} pageSizeOptions={[10, 20, 50]}
        cardBreakpoint={640} showDensityToggle={false} exportable exportFileName="주문"
        selectable selectedRowIds={selected} onSelectedRowIdsChange={(ids) => onWorkChange((current) => ({ ...current, selected: ids }))}
        isRowSelectable={(row) => pending === null && (row.status === "paid" || row.status === "ready")}
        emptyMessage={orders.length ? "이 상태의 주문이 없습니다." : "아직 들어온 주문이 없습니다."}
        selectionActions={
          <>
            {picked("paid").length > 0 && <Button loading={pending === "accept"} disabled={pending !== null} onClick={() => void run("accept")}>{picked("paid").length}건 주문 확인</Button>}
            {picked("ready").length > 0 && <Button loading={pending === "ship"} disabled={pending !== null} onClick={() => void run("ship")}>{picked("ready").length}건 출고</Button>}
          </>
        } />
      <OrderDrawer shop={shop} id={opened} onClose={() => setOpened(null)} onAccept={(id) => accept([id])} onShip={(id) => ship([id])}
        onCancel={async (id, reason) => {
          onChange(await api.cancel(id, reason));
          settle([id]);
          toast.show({ severity: "success", message: `${id} 주문을 취소했습니다.` });
          keepFocus();
        }} />
    </section>
  );
}
