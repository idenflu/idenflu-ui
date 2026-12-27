import type { Line, OrderStatus, Product } from "./data";

export const statusColors: Record<OrderStatus, "info" | "warning" | "success" | "neutral"> = {
  paid: "info", ready: "warning", shipped: "success", cancelled: "neutral",
};
export const productOf = (products: readonly Product[], id: string) => products.find((product) => product.id === id)!;
export const totalOf = (products: readonly Product[], lines: readonly Line[]) =>
  lines.reduce((sum, line) => sum + productOf(products, line.product).price * line.quantity, 0);
export const summaryOf = (products: readonly Product[], lines: readonly Line[]) =>
  `${productOf(products, lines[0].product).name}${lines.length > 1 ? ` 외 ${lines.length - 1}종` : ""}`;
