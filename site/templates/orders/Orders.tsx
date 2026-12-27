import * as React from "react";
import { Alert, AlertDescription, AlertTitle, Button, Chip, DataGrid, Heading, Segmented, Select, useToast, type DataGridColumn } from "@idenflu/idf-ui-react";
import { won } from "../shared/format";
import { useFocusFallback, useMedia } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { OrdersApi, ShipResult, Shop } from "./api";
import { orderStatuses, type Order, type OrderStatus } from "./data";
import { productOf, statusColors, summaryOf, totalOf } from "./labels";
import { OrderDrawer } from "./OrderDrawer";

type Filter = OrderStatus | "all";

export function Orders({ api, shop, onChange, onOpenStock }: {
  api: OrdersApi; shop: Shop; onChange: (shop: Shop) => void; onOpenStock: () => void;
}) {
  const toast = useToast();
  const wide = useMedia("(min-width: 721px)");
  const [filter, setFilter] = React.useState<Filter>("ready");
  const [selected, setSelected] = React.useState<string[]>([]);
  const [opened, setOpened] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState<"accept" | "ship" | null>(null);
  const [failed, setFailed] = React.useState<ShipResult["failed"]>([]);
  const [failure, setFailure] = React.useState("");
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading, opened !== null);

  const { orders, products } = shop;
  const rows = filter === "all" ? orders : orders.filter((order) => order.status === filter);
  const filters = [["paid", orderStatuses.paid], ["ready", orderStatuses.ready], ["shipped", orderStatuses.shipped], ["cancelled", orderStatuses.cancelled], ["all", "전체"]]
    .map(([value, label]) => ({ value, label: `${label} ${value === "all" ? orders.length : orders.filter((order) => order.status === value).length}` }));
  const picked = (status: OrderStatus) => orders.filter((order) => order.status === status && selected.includes(order.id)).map((order) => order.id);
  const open = (next: string) => {
    setFilter(next as Filter);
    setSelected([]);
  };

  const accept = async (ids: readonly string[]) => {
    onChange(await api.accept(ids));
    toast.show({ severity: "success", message: `주문 ${ids.length}건을 출고 준비로 넘겼습니다.` });
    setSelected([]);
    keepFocus();
  };
  const ship = async (ids: readonly string[]) => {
    const result = await api.ship(ids);
    onChange(result.shop);
    setFailed(result.failed);
    // 출고하지 못한 주문은 선택한 채로 두어 재고를 채운 뒤 바로 다시 처리합니다.
    setSelected(result.failed.map((item) => item.id));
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
  // 다시 출고했거나 취소한 주문은 안내에서도 빠집니다.
  const waiting = failed.filter((item) => orders.some((order) => order.id === item.id && order.status === "ready"));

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
      {waiting.length > 0 && (
        <Alert severity="warning" role="alert" action={<Button size="sm" variant="outline" color="secondary" onClick={onOpenStock}>부족한 재고 보기</Button>}>
          <AlertTitle>재고가 모자라 출고하지 못한 주문 {waiting.length}건</AlertTitle>
          <AlertDescription>
            <ul className="app-plain-list">
              {waiting.map((item) => (
                <li key={item.id}>
                  {item.id}: {item.shortages.map(({ product, lack }) => `${productOf(products, product).name} ${lack}개 부족`).join(", ")}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      <DataGrid key={filter} label="주문" rows={rows} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => `${row.id} ${row.customer}`}
        searchLabel="주문 번호나 주문자 검색" defaultSort={{ columnId: "orderedAt", direction: "desc" }} defaultPageSize={10} pageSizeOptions={[10, 20, 50]}
        cardBreakpoint={640} showDensityToggle={false} exportable exportFileName="주문"
        selectable selectedRowIds={selected} onSelectedRowIdsChange={setSelected}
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
          setSelected((current) => current.filter((item) => item !== id));
          toast.show({ severity: "success", message: `${id} 주문을 취소했습니다.` });
          keepFocus();
        }} />
    </section>
  );
}
