export type Product = { id: string; name: string; category: string; price: number; stock: number; safety: number };
export type OrderStatus = "paid" | "ready" | "shipped" | "cancelled";
export type Line = { product: string; quantity: number };
export type Order = {
  id: string;
  customer: string;
  address: string;
  phone: string;
  lines: Line[];
  status: OrderStatus;
  orderedAt: string;
  updatedAt: string;
  cancelReason?: string;
};
export type MovementKind = "ship" | "receive" | "return" | "adjust";
export type Movement = { id: string; at: string; kind: MovementKind; product: string; change: number; stock: number; note: string };

export const orderStatuses: Record<OrderStatus, string> = { paid: "결제 완료", ready: "출고 준비", shipped: "출고 완료", cancelled: "취소" };
export const movementKinds: Record<MovementKind, string> = { ship: "출고", receive: "입고", return: "취소 회수", adjust: "재고 조정" };

export const products: Product[] = [
  { id: "BD-101", name: "원목 독서대", category: "문구", price: 28000, stock: 42, safety: 15 },
  { id: "BD-102", name: "무선 충전 독서등", category: "조명", price: 49000, stock: 2, safety: 12 },
  { id: "BD-103", name: "리넨 북커버", category: "문구", price: 17000, stock: 63, safety: 20 },
  { id: "BD-104", name: "황동 책갈피", category: "문구", price: 9000, stock: 128, safety: 40 },
  { id: "BD-105", name: "접이식 북스탠드", category: "가구", price: 36000, stock: 0, safety: 8 },
  { id: "BD-106", name: "도자기 머그", category: "생활", price: 22000, stock: 31, safety: 10 },
  { id: "BD-107", name: "필기용 노트 3권", category: "문구", price: 12000, stock: 94, safety: 30 },
  { id: "BD-108", name: "벽걸이 선반", category: "가구", price: 54000, stock: 9, safety: 8 },
];

const customers = ["김하늘", "이준영", "박소라", "최민규", "정다은", "강예린", "조성민", "윤서희", "장동현", "임수빈", "한유진", "오지훈"];
const districts = ["서울 마포구 월드컵로 21", "경기 성남시 분당구 판교로 108", "부산 해운대구 센텀로 35", "대전 유성구 대학로 77", "서울 성동구 왕십리로 12", "광주 서구 상무대로 90"];
const baskets: Line[][] = [
  [{ product: "BD-101", quantity: 1 }, { product: "BD-104", quantity: 2 }],
  [{ product: "BD-102", quantity: 4 }],
  [{ product: "BD-103", quantity: 2 }, { product: "BD-106", quantity: 1 }],
  [{ product: "BD-105", quantity: 1 }],
  [{ product: "BD-107", quantity: 3 }],
  [{ product: "BD-102", quantity: 3 }, { product: "BD-101", quantity: 1 }],
  [{ product: "BD-108", quantity: 1 }, { product: "BD-104", quantity: 1 }],
];
const two = (value: number) => String(value).padStart(2, "0");

// 최근 주문일수록 앞 단계에 있고, 먼저 들어온 주문은 이미 출고했습니다.
export const orders: Order[] = Array.from({ length: 28 }, (_, index) => {
  const status: OrderStatus = index % 9 === 8 ? "cancelled" : index < 6 ? "paid" : index < 14 ? "ready" : "shipped";
  const day = 26 - Math.floor(index / 5);
  const orderedAt = `2026-12-${two(day)} ${two(21 - (index % 5) * 3)}:${two((index * 23) % 60)}`;
  return {
    id: `O-${26120 - index}`,
    customer: customers[index % customers.length],
    address: districts[index % districts.length],
    phone: `010-${4200 + index * 31}-${7100 + index * 47}`,
    lines: baskets[index % baskets.length],
    status,
    orderedAt,
    updatedAt: orderedAt,
    ...(status === "cancelled" && { cancelReason: "고객 변심" }),
  };
});

export const movements: Movement[] = [
  { id: "H-6", at: "2026-12-25 17:40", kind: "ship", product: "BD-104", change: -2, stock: 128, note: "O-26106 출고" },
  { id: "H-5", at: "2026-12-25 11:05", kind: "receive", product: "BD-103", change: 40, stock: 63, note: "정기 입고" },
  { id: "H-4", at: "2026-12-24 16:22", kind: "adjust", product: "BD-106", change: -2, stock: 31, note: "파손 폐기" },
  { id: "H-3", at: "2026-12-24 10:12", kind: "ship", product: "BD-102", change: -4, stock: 2, note: "O-26105 출고" },
  { id: "H-2", at: "2026-12-23 14:30", kind: "return", product: "BD-101", change: 1, stock: 42, note: "O-26103 출고 취소" },
  { id: "H-1", at: "2026-12-23 09:18", kind: "receive", product: "BD-108", change: 10, stock: 9, note: "정기 입고" },
];
