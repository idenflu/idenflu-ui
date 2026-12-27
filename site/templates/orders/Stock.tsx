import * as React from "react";
import {
  Alert, Button, Checkbox, Chip, DataGrid, Dialog, DialogActions, DialogContent, DialogTitle, Heading, NumberField, TextField, useToast, type DataGridColumn,
} from "@idenflu/idf-ui-react";
import { number, won } from "../shared/format";
import { useFocusFallback, useLast } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import type { OrdersApi, Shop } from "./api";
import type { Product } from "./data";

type Change = { kind: "receive" | "adjust"; product: Product };

function StockDialog({ api, change, onClose, onSaved }: { api: OrdersApi; change: Change | null; onClose: () => void; onSaved: (shop: Shop, message: string) => void }) {
  const shown = useLast(change);
  const [quantity, setQuantity] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");
  const [issues, setIssues] = React.useState<{ quantity?: string; note?: string }>({});
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const quantityField = React.useRef<HTMLInputElement>(null);
  const noteField = React.useRef<HTMLInputElement>(null);
  const formId = React.useId();
  React.useEffect(() => {
    if (change) { setQuantity(null); setNote(""); setIssues({}); setFailure(""); }
  }, [change]);
  if (!shown) return null;
  const { kind, product } = shown;
  const receiving = kind === "receive";
  const amount = quantity === null || quantity === "" ? null : Number(quantity);
  const next = amount === null ? null : receiving ? product.stock + amount : amount;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const least = receiving ? 1 : 0;
    if (amount === null || !Number.isInteger(amount) || amount < least) {
      setIssues({ quantity: receiving ? "1개 이상 입력해주세요." : "0개 이상 입력해주세요." });
      return quantityField.current?.focus();
    }
    if (!receiving && !note.trim()) {
      setIssues({ note: "조정한 이유를 입력해주세요." });
      return noteField.current?.focus();
    }
    setPending(true);
    setFailure("");
    try {
      const shop = await (receiving ? api.receive : api.adjust)(product.id, amount, note.trim());
      onSaved(shop, receiving ? `${product.name} ${number(amount)}개를 입고했습니다.` : `${product.name} 재고를 ${number(amount)}개로 맞췄습니다.`);
      onClose();
    } catch (error) {
      if (error instanceof Rejection && error.field === "quantity") {
        setIssues({ quantity: error.message });
        quantityField.current?.focus();
      } else setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog open={change !== null} size={440} initialFocusRef={quantityField} onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
      <DialogTitle>{receiving ? "입고 등록" : "재고 조정"}</DialogTitle>
      <DialogContent>
        <form id={formId} noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
          <p>{product.name} · 현재 재고 {number(product.stock)}개</p>
          <NumberField ref={quantityField} label={receiving ? "입고 수량" : "실제 수량"} required unit="개" min={receiving ? "1" : "0"} max="99999" decimals={0}
            value={quantity} error={issues.quantity} readOnly={pending} helperText={next === null ? undefined : `저장하면 재고가 ${number(next)}개가 됩니다.`}
            onValueChange={(value) => { setQuantity(value); setIssues((current) => ({ ...current, quantity: undefined })); }} />
          <TextField ref={noteField} label={receiving ? "메모" : "조정 사유"} required={!receiving} maxLength={60} autoComplete="off" value={note} error={issues.note} readOnly={pending}
            placeholder={receiving ? "예: 정기 입고" : "예: 파손 폐기"} onChange={(event) => { setNote(event.target.value); setIssues((current) => ({ ...current, note: undefined })); }} />
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>취소</Button>
        <Button type="submit" form={formId} loading={pending}>{receiving ? "입고" : "조정"}</Button>
      </DialogActions>
    </Dialog>
  );
}

const levelOf = (product: Product) => (product.stock === 0 ? "품절" : product.stock < product.safety ? "부족" : "충분");
const levelColors = { 품절: "danger", 부족: "warning", 충분: "success" } as const;

export function Stock({ api, shop, onChange, shortOnly, onShortOnlyChange }: {
  api: OrdersApi; shop: Shop; onChange: (shop: Shop) => void; shortOnly: boolean; onShortOnlyChange: (shortOnly: boolean) => void;
}) {
  const toast = useToast();
  const [change, setChange] = React.useState<Change | null>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading, change !== null);
  const { products, orders } = shop;
  const rows = shortOnly ? products.filter((product) => product.stock < product.safety) : products;
  // 출고를 기다리는 주문에 필요한 수량입니다.
  const reserved = (id: string) => orders.filter((order) => order.status === "ready" || order.status === "paid")
    .flatMap((order) => order.lines).reduce((sum, line) => sum + (line.product === id ? line.quantity : 0), 0);

  const columns: DataGridColumn<Product>[] = [
    {
      id: "name", header: "상품", accessor: (row) => row.name, searchAccessor: (row) => `${row.name} ${row.id}`, card: "title", minWidth: 180, flex: 2,
      cell: (row) => <span>{row.name}<span className="app-sub">{row.id} · {row.category}</span></span>,
    },
    {
      id: "level", header: "상태", accessor: levelOf, card: "aside", width: 100,
      cell: (row) => <Chip size="sm" color={levelColors[levelOf(row)]}>{levelOf(row)}</Chip>,
    },
    { id: "stock", header: "현재 재고", accessor: (row) => row.stock, align: "end", minWidth: 100, flex: 1, cell: (row) => `${number(row.stock)}개` },
    { id: "reserved", header: "출고 대기", accessor: (row) => reserved(row.id), align: "end", minWidth: 100, flex: 1, cell: (row) => `${number(reserved(row.id))}개` },
    { id: "safety", header: "안전 재고", accessor: (row) => row.safety, align: "end", minWidth: 100, flex: 1, cell: (row) => `${number(row.safety)}개` },
    { id: "price", header: "판매가", accessor: (row) => row.price, align: "end", minWidth: 100, flex: 1, cell: (row) => won(row.price) },
    {
      id: "actions", header: "작업", accessor: () => "", card: "action", width: 160, sortable: false, exportable: false,
      cell: (row) => (
        <span className="app-row">
          <Button size="sm" variant="outline" color="secondary" aria-label={`${row.name} 입고`} onClick={() => setChange({ kind: "receive", product: row })}>입고</Button>
          <Button size="sm" variant="ghost" color="secondary" aria-label={`${row.name} 재고 조정`} onClick={() => setChange({ kind: "adjust", product: row })}>조정</Button>
        </span>
      ),
    },
  ];
  return (
    <section className="app-stack" aria-labelledby="ord-stock-title">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="ord-stock-title" ref={heading} tabIndex={-1}>{shortOnly ? "부족한 상품" : "전체 상품"} {rows.length}종</Heading>
        <Checkbox label="부족한 상품만" checked={shortOnly} onChange={(event) => onShortOnlyChange(event.target.checked)} />
      </div>
      <DataGrid label="재고" rows={rows} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => row.name} searchLabel="상품 이름이나 코드 검색"
        cardBreakpoint={760} showDensityToggle={false} pagination={false} exportable exportFileName="재고"
        emptyMessage={shortOnly ? "모든 상품이 안전 재고보다 많습니다." : "등록한 상품이 없습니다."} />
      <StockDialog api={api} change={change} onClose={() => setChange(null)}
        onSaved={(next, message) => {
          onChange(next);
          toast.show({ severity: "success", message });
          keepFocus();
        }} />
    </section>
  );
}
