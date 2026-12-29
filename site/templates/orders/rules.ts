import type { Order, Product } from "./data";

export type Shortage = { product: string; lack: number };
export type ShippingPlan = { ready: string[]; short: { id: string; shortages: Shortage[] }[] };

/**
 * 지금 재고로 출고할 수 있는 주문과 모자란 수량을 앞 주문부터 차례로 계산합니다. 앞 주문에 쓴 재고는 다음 주문에서
 * 빼므로 같은 상품을 여러 주문이 기다릴 때도 맞습니다. 한 주문의 모든 상품이 있을 때만 출고합니다.
 */
export function planShipping(orders: readonly Order[], products: readonly Product[]): ShippingPlan {
  const stock = new Map(products.map((product) => [product.id, product.stock]));
  const plan: ShippingPlan = { ready: [], short: [] };
  for (const { id, lines, status } of orders) {
    if (status !== "ready") continue;
    const shortages = lines.flatMap(({ product, quantity }) => {
      const lack = quantity - (stock.get(product) ?? 0);
      return lack > 0 ? [{ product, lack }] : [];
    });
    if (shortages.length) {
      plan.short.push({ id, shortages });
      continue;
    }
    for (const { product, quantity } of lines) stock.set(product, (stock.get(product) ?? 0) - quantity);
    plan.ready.push(id);
  }
  return plan;
}
