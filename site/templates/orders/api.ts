import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import {
  movements as sampleMovements, orders as sampleOrders, products as sampleProducts, type Movement, type MovementKind, type Order, type Product,
} from "./data";

export type Shop = { orders: Order[]; products: Product[]; movements: Movement[] };
export type Shortage = { product: string; lack: number };
export type ShipResult = { shop: Shop; shipped: string[]; failed: { id: string; shortages: Shortage[] }[] };

/** 주문, 재고와 이력은 서로 맞아야 하므로 처리한 뒤의 세 자료를 한 번에 반환합니다. */
export function createOrdersApi(empty: boolean) {
  let orders: Order[] = empty ? [] : structuredClone(sampleOrders);
  let products: Product[] = structuredClone(sampleProducts);
  let movements: Movement[] = empty ? [] : structuredClone(sampleMovements);
  let sequence = movements.length;
  const shop = (): Shop => ({ orders, products, movements });

  const find = (id: string) => {
    const order = orders.find((item) => item.id === id);
    if (!order) throw new Rejection("주문을 찾을 수 없습니다. 목록을 다시 조회하세요.");
    return order;
  };
  const patch = (id: string, next: Partial<Order>) => {
    orders = orders.map((order) => (order.id === id ? { ...order, ...next, updatedAt: now() } : order));
  };
  const changeStock = (id: string, change: number, kind: MovementKind, note: string) => {
    products = products.map((product) => (product.id === id ? { ...product, stock: product.stock + change } : product));
    const { stock } = products.find((product) => product.id === id)!;
    movements = [{ id: `H-${(sequence += 1)}`, at: now(), kind, product: id, change, stock, note }, ...movements];
  };

  return {
    shop: (signal: AbortSignal) => respond("read", shop, signal),

    accept: (ids: readonly string[]) => respond("write", () => {
      for (const id of ids) if (find(id).status === "paid") patch(id, { status: "ready" });
      return shop();
    }),

    /** 한 주문의 모든 상품이 있을 때만 출고합니다. 모자란 주문은 부족 수량과 함께 돌려줍니다. */
    ship: (ids: readonly string[]) => respond("write", (): ShipResult => {
      const shipped: string[] = [];
      const failed: ShipResult["failed"] = [];
      for (const id of ids) {
        const order = find(id);
        if (order.status !== "ready") continue;
        const shortages = order.lines.flatMap(({ product, quantity }) => {
          const lack = quantity - products.find((item) => item.id === product)!.stock;
          return lack > 0 ? [{ product, lack }] : [];
        });
        if (shortages.length) {
          failed.push({ id, shortages });
          continue;
        }
        for (const { product, quantity } of order.lines) changeStock(product, -quantity, "ship", `${id} 출고`);
        patch(id, { status: "shipped" });
        shipped.push(id);
      }
      return { shop: shop(), shipped, failed };
    }),

    /** 이미 출고한 주문을 취소하면 상품을 재고로 되돌립니다. */
    cancel: (id: string, reason: string) => respond("write", () => {
      const order = find(id);
      if (order.status === "cancelled") throw new Rejection("이미 취소한 주문입니다.");
      if (order.status === "shipped") for (const { product, quantity } of order.lines) changeStock(product, quantity, "return", `${id} 출고 취소`);
      patch(id, { status: "cancelled", cancelReason: reason });
      return shop();
    }),

    receive: (product: string, quantity: number, note: string) => respond("write", () => {
      changeStock(product, quantity, "receive", note || "입고");
      return shop();
    }),

    /** 실제로 센 수량을 받아 차이를 이력에 남깁니다. */
    adjust: (product: string, counted: number, reason: string) => respond("write", () => {
      const change = counted - products.find((item) => item.id === product)!.stock;
      if (!change) throw new Rejection("현재 재고와 같은 수량입니다.", "quantity");
      changeStock(product, change, "adjust", reason);
      return shop();
    }),
  };
}

export type OrdersApi = ReturnType<typeof createOrdersApi>;
