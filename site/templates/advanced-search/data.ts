import { dateOf } from "../shared/format";
import type { Condition, FieldId, Group, OperatorId, Query } from "./query";

export type Status = "waiting" | "working" | "hold" | "done";
export type Ticket = {
  id: string;
  title: string;
  customer: string;
  status: Status;
  topic: string;
  /** 담당자가 없으면 "none"입니다. */
  assignee: string;
  receivedOn: string;
  amount: number;
  reopened: number;
};
/** 상세를 열 때만 조회하는 내용입니다. */
export type TicketDetail = Ticket & { body: string; answer: string | null };
/** 결과 표에서 정렬할 수 있는 열입니다. */
export const sortIds = ["title", "status", "topic", "customer", "assignee", "receivedOn", "amount", "reopened"] as const;
export type SortId = (typeof sortIds)[number];
export type SavedQuery = { id: string; name: string; favorite: boolean; query: Query };

export const statuses: { value: Status; label: string }[] = [
  { value: "waiting", label: "대기" }, { value: "working", label: "처리 중" }, { value: "hold", label: "보류" }, { value: "done", label: "완료" },
];
export const topics = [
  { value: "refund", label: "환불" }, { value: "delivery", label: "배송" }, { value: "product", label: "상품" }, { value: "account", label: "계정" },
];
export const users = [{ value: "seoyeon", label: "김서연" }, { value: "minjae", label: "박민재" }];
export const assignees = [...users, { value: "yujin", label: "정유진" }, { value: "none", label: "미지정" }];

const titles: Record<string, readonly string[]> = {
  refund: ["환불 금액이 결제 금액과 다릅니다", "부분 환불을 요청합니다", "환불이 아직 들어오지 않았습니다"],
  delivery: ["배송지를 바꾸고 싶습니다", "배송 완료인데 상품을 받지 못했습니다", "배송 예정일이 다시 미뤄졌습니다"],
  product: ["조립 부품이 하나 빠져 있습니다", "교환한 상품도 다시 고장 났습니다", "호환되는 모델인지 확인해주세요"],
  account: ["로그인 인증 문자가 오지 않습니다", "휴면 계정을 풀어주세요", "사업자 정보를 바꾸고 싶습니다"],
};
const bodies: Record<string, string> = {
  refund: "취소한 주문의 환불 내역을 확인해주세요. 결제할 때 받은 할인까지 반영된 금액인지 궁금합니다.",
  delivery: "배송 조회 화면의 내용이 실제와 다릅니다. 현재 위치와 받을 수 있는 날짜를 알려주세요.",
  product: "설명서를 따라 확인했지만 해결되지 않았습니다. 필요한 부품이나 교환 방법을 안내해주세요.",
  account: "여러 번 다시 시도했지만 같은 화면으로 돌아옵니다. 본인 확인에 필요한 서류가 있으면 알려주세요.",
};
export const detailOf = (ticket: Ticket): TicketDetail => ({
  ...ticket, body: bodies[ticket.topic],
  answer: ticket.status === "done" ? "요청하신 내용을 처리하고 고객에게 결과를 안내했습니다." : null,
});
const customers = ["김하늘", "이준영", "박소라", "최민규", "정다은", "강예린", "조성민", "윤서희", "장동현", "임수빈", "한유진"];

/** '최근 7일' 같은 조건을 언제 열어도 써 볼 수 있도록 접수일을 오늘부터 거꾸로 매깁니다. */
export function createTickets(): Ticket[] {
  const today = new Date();
  return Array.from({ length: 48 }, (_, index) => {
    const topic = topics[(index * 3 + Math.floor(index / 4)) % topics.length].value;
    const status: Status = index < 14 ? (index % 3 === 1 ? "working" : "waiting") : index % 9 === 0 ? "hold" : index % 7 === 0 ? "working" : "done";
    return {
      id: `Q-${5048 - index}`,
      title: titles[topic][index % 3],
      customer: customers[index % customers.length],
      status,
      topic,
      assignee: status === "waiting" && index % 2 === 0 ? "none" : assignees[index % 3].value,
      receivedOn: dateOf(new Date(today.getFullYear(), today.getMonth(), today.getDate() - Math.floor(index * 0.8))),
      amount: topic === "account" ? 0 : 18000 + ((index * 37) % 29) * 14000,
      reopened: index % 5 === 2 ? 2 : index % 4 === 3 ? 1 : 0,
    };
  });
}

const condition = (field: FieldId, operator: OperatorId, ...values: string[]): Condition => ({ key: `${field}-${operator}`, field, operator, values });
const group = (key: string, ...conditions: Condition[]): Group => ({ key, match: "all", conditions });

/** 처음 쓰는 사용자에게 보여 줄 저장한 조건입니다. 사용자마다 목록이 다릅니다. */
export const savedQueries: Record<string, SavedQuery[]> = {
  seoyeon: [
    { id: "saved-1", name: "담당자 없는 새 문의", favorite: true, query: { match: "any", groups: [group("a", condition("status", "in", "waiting"), condition("assignee", "in", "none"))] } },
    { id: "saved-2", name: "먼저 볼 문의", favorite: true, query: { match: "any", groups: [
      group("a", condition("status", "in", "waiting"), condition("amount", "gte", "300000")),
      group("b", condition("reopened", "gte", "2"), condition("status", "notIn", "done")),
    ] } },
    { id: "saved-3", name: "최근 환불 문의", favorite: false, query: { match: "any", groups: [group("a", condition("topic", "in", "refund"), condition("receivedOn", "recent", "14"))] } },
  ],
  minjae: [
    { id: "saved-1", name: "내가 맡은 문의", favorite: true, query: { match: "any", groups: [group("a", condition("assignee", "in", "minjae"), condition("status", "notIn", "done"))] } },
  ],
};
