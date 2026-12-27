import * as React from "react";
import {
  Alert, Button, Chip, DescriptionList, DescriptionListItem, Dialog, DialogActions, DialogContent, DialogTitle, Drawer, DrawerActions,
  DrawerContent, DrawerTitle, Heading, IconButton, Select, TextArea,
} from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { won } from "../shared/format";
import { useLast } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { Shop } from "./api";
import { orderStatuses, type Order } from "./data";
import { productOf, statusColors, totalOf } from "./labels";

const reasons = ["고객 변심", "상품 품절", "주소 오류", "기타"].map((value) => ({ value, label: value }));

function CancelDialog({ order, open, onClose, onCancel }: { order: Order; open: boolean; onClose: () => void; onCancel: (reason: string) => Promise<void> }) {
  const [reason, setReason] = React.useState("");
  const [detail, setDetail] = React.useState("");
  const [issue, setIssue] = React.useState<{ field: "reason" | "detail"; message: string } | null>(null);
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const reasonField = React.useRef<HTMLButtonElement>(null);
  const detailField = React.useRef<HTMLTextAreaElement>(null);
  React.useEffect(() => {
    if (open) { setReason(""); setDetail(""); setIssue(null); setFailure(""); }
  }, [open]);
  const submit = async () => {
    if (!reason) {
      setIssue({ field: "reason", message: "취소 사유를 골라주세요." });
      return reasonField.current?.focus();
    }
    if (reason === "기타" && !detail.trim()) {
      setIssue({ field: "detail", message: "어떤 사유인지 입력해주세요." });
      return detailField.current?.focus();
    }
    setPending(true);
    setFailure("");
    try {
      await onCancel(reason === "기타" ? detail.trim() : reason);
      onClose();
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog open={open} size={440} initialFocusRef={reasonField} onOpenChange={(next) => { if (!next && !pending) onClose(); }}>
      <DialogTitle>{order.id} 주문 취소</DialogTitle>
      <DialogContent>
        <div className="app-stack">
          <p>{order.status === "shipped" ? "이미 출고한 주문입니다. 취소하면 상품을 재고로 되돌리고 이력에 남깁니다." : "취소한 주문은 다시 진행할 수 없습니다."}</p>
          <Select ref={reasonField} label="취소 사유" required options={reasons} value={reason} readOnly={pending}
            error={issue?.field === "reason" && issue.message} onValueChange={(value) => { setReason(value); setIssue(null); }} />
          {reason === "기타" && (
            <TextArea ref={detailField} label="상세 사유" required rows={3} maxLength={100} value={detail} readOnly={pending}
              error={issue?.field === "detail" && issue.message} onChange={(event) => { setDetail(event.target.value); setIssue(null); }} />
          )}
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 사유는 그대로 있습니다.</Alert>}
        </div>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>돌아가기</Button>
        <Button color="danger" loading={pending} onClick={() => void submit()}>주문 취소</Button>
      </DialogActions>
    </Dialog>
  );
}

export function OrderDrawer({ shop, id, onClose, onAccept, onShip, onCancel }: {
  shop: Shop;
  id: string | null;
  onClose: () => void;
  onAccept: (id: string) => Promise<void>;
  onShip: (id: string) => Promise<void>;
  onCancel: (id: string, reason: string) => Promise<void>;
}) {
  const shown = useLast(id);
  const order = shop.orders.find((item) => item.id === shown);
  const [pending, setPending] = React.useState(false);
  const [failure, setFailure] = React.useState("");
  const [cancelling, setCancelling] = React.useState(false);
  React.useEffect(() => setFailure(""), [id]);
  const run = async (action: (id: string) => Promise<void>) => {
    if (!order) return;
    setPending(true);
    setFailure("");
    try {
      await action(order.id);
      onClose();
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  const lacking = order?.status === "ready" || order?.status === "paid"
    ? order.lines.filter((line) => line.quantity > productOf(shop.products, line.product).stock) : [];
  return (
    <>
      <Drawer open={id !== null} onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
        <header>
          <DrawerTitle>{shown} 주문</DrawerTitle>
          <IconButton label="주문 정보 닫기" variant="ghost" color="secondary" disabled={pending} onClick={onClose}><XIcon /></IconButton>
        </header>
        <DrawerContent>
          {order && (
            <div className="app-stack ord-detail">
              <DescriptionList labelPosition="left">
                <DescriptionListItem label="상태"><Chip size="sm" color={statusColors[order.status]}>{orderStatuses[order.status]}</Chip></DescriptionListItem>
                <DescriptionListItem label="주문자">{order.customer}</DescriptionListItem>
                <DescriptionListItem label="연락처">{order.phone}</DescriptionListItem>
                <DescriptionListItem label="배송지">{order.address}</DescriptionListItem>
                <DescriptionListItem label="주문 시각">{order.orderedAt}</DescriptionListItem>
                {order.cancelReason && <DescriptionListItem label="취소 사유">{order.cancelReason}</DescriptionListItem>}
              </DescriptionList>
              <section className="app-stack" aria-labelledby="ord-lines">
                <Heading as="h3" size="sm" id="ord-lines">주문 상품</Heading>
                <ul className="ord-lines">
                  {order.lines.map((line) => {
                    const product = productOf(shop.products, line.product);
                    const lack = lacking.includes(line) ? line.quantity - product.stock : 0;
                    return (
                      <li key={line.product}>
                        <span>
                          {product.name}
                          <span className="app-sub">{won(product.price)} × {line.quantity}개{lack > 0 && <strong className="ord-lack"> · 재고 {lack}개 부족</strong>}</span>
                        </span>
                        <span className="app-number">{won(product.price * line.quantity)}</span>
                      </li>
                    );
                  })}
                </ul>
                <p className="ord-total"><span>합계</span><strong className="app-number">{won(totalOf(shop.products, order.lines))}</strong></p>
              </section>
              {failure && <Alert severity="danger" role="alert">{failure}</Alert>}
            </div>
          )}
        </DrawerContent>
        <DrawerActions>
          {order && order.status !== "cancelled" && <Button variant="outline" color="danger" disabled={pending} onClick={() => setCancelling(true)}>주문 취소</Button>}
          {order?.status === "paid" && <Button loading={pending} onClick={() => void run(onAccept)}>주문 확인</Button>}
          {order?.status === "ready" && <Button loading={pending} onClick={() => void run(onShip)}>출고</Button>}
          {order?.status === "cancelled" && <Button variant="outline" color="secondary" onClick={onClose}>닫기</Button>}
        </DrawerActions>
      </Drawer>
      {order && (
        <CancelDialog order={order} open={cancelling} onClose={() => setCancelling(false)}
          onCancel={async (reason) => {
            await onCancel(order.id, reason);
            onClose();
          }} />
      )}
    </>
  );
}
