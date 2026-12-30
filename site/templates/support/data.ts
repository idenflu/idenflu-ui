import { dateOf } from "../shared/format";

export type Plan = "스타터" | "비즈니스" | "엔터프라이즈";
export type Customer = { id: string; name: string; company: string; plan: Plan; phone: string; email: string; note?: string };
export type TicketStatus = "new" | "open" | "waiting" | "done";
export type EntryKind = "message" | "reply" | "memo" | "taken" | "transfer" | "done" | "reopened";
export type Entry = {
  at: string;
  kind: EntryKind;
  /** 기록을 남긴 담당자의 ID입니다. 고객이 보낸 문의에는 없습니다. */
  by?: string;
  /** 문의·답변·메모의 내용이나 이관할 때 전한 내용입니다. */
  text?: string;
  /** 이관에만 있습니다. */
  to?: string;
  reason?: string;
};
export type Ticket = {
  id: string;
  title: string;
  channel: string;
  customer: string;
  /** 아직 맡은 사람이 없으면 null입니다. */
  assignee: string | null;
  status: TicketStatus;
  updatedAt: string;
  /** 오래된 순서입니다. 이관하거나 다시 열어도 앞선 기록을 남깁니다. */
  entries: Entry[];
};
/** 고객 문의가 들어온 뒤 답변해야 하는 시간(시간 단위)입니다. 요금제마다 다릅니다. */
export const replyHours: Record<Plan, number> = { "스타터": 24, "비즈니스": 4, "엔터프라이즈": 2 };

/** 한 번에 조회하는 상담과 고객입니다. */
export type Desk = { tickets: Ticket[]; customers: Customer[] };

export const agents = [
  { value: "A-01", label: "김서연", description: "고객지원팀" },
  { value: "A-02", label: "박준호", description: "기술지원팀" },
  { value: "A-03", label: "이수민", description: "정산팀" },
  { value: "A-04", label: "최다은", description: "고객지원팀 · 휴가 중", away: true },
];
export const reasons = ["기술 확인 필요", "결제·정산 확인 필요", "담당 고객사", "업무량 조정", "기타"] as const;

export const customers: Customer[] = [
  { id: "C-201", name: "한지원", company: "소담식품", plan: "비즈니스", phone: "010-2345-6701", email: "jiwon.han@sodam.example", note: "오후 2시 이후 통화를 원합니다." },
  { id: "C-202", name: "오민석", company: "푸른물류", plan: "엔터프라이즈", phone: "010-3456-7802", email: "minseok.oh@pureun.example" },
  { id: "C-203", name: "정하늘", company: "온새미공방", plan: "스타터", phone: "010-4567-8903", email: "haneul@onsaemi.example" },
  { id: "C-204", name: "유세진", company: "다온의원", plan: "비즈니스", phone: "010-5678-9004", email: "sejin.yoo@daon.example" },
];

/** 자주 쓰는 답변입니다. {고객}은 고객 이름으로 바꾸고, 대괄호로 적은 부분은 보내기 전에 담당자가 채웁니다. */
export const phrases = [
  { id: "check", title: "확인 중 안내", text: "{고객}님, 문의하신 내용을 확인하고 있습니다. [예상 시각]까지 결과를 알려드리겠습니다." },
  { id: "ask", title: "추가 정보 요청", text: "정확히 확인할 수 있도록 [필요한 정보]를 보내주시면 감사하겠습니다." },
  { id: "done", title: "처리 완료 안내", text: "{고객}님, 요청하신 내용을 처리했습니다. 이용하시면서 불편한 점이 있으면 이 상담에 이어서 남겨주세요." },
] as const;

/** 언제 열어도 기한이 남은 상담과 지난 상담을 함께 볼 수 있도록 지금부터 거꾸로 센 시각을 적습니다. */
const ago = (hours: number, minutes = 0) => {
  const date = new Date(Date.now() - (hours * 60 + minutes) * 60000), pad = (value: number) => String(value).padStart(2, "0");
  return `${dateOf(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
const days = 24;

export const createTickets = (): Ticket[] => [
  {
    id: "CS-1048", title: "직원 초대 메일이 오지 않아요", channel: "이메일", customer: "C-203", assignee: null, status: "new", updatedAt: ago(2),
    entries: [{ at: ago(2), kind: "message", text: "새로 온 직원 두 명에게 초대를 보냈는데 메일이 도착하지 않습니다. 스팸함에도 없습니다." }],
  },
  {
    id: "CS-1047", title: "주문 내역 연동이 중간에 멈춥니다", channel: "채팅", customer: "C-201", assignee: "A-01", status: "open", updatedAt: ago(3, 20),
    entries: [
      { at: ago(5), kind: "message", text: "조금 전부터 쇼핑몰 주문이 절반만 들어옵니다. 그 전까지는 문제가 없었습니다." },
      { at: ago(4, 50), kind: "taken", by: "A-01" },
      { at: ago(4, 40), kind: "reply", by: "A-01", text: "불편을 드려 죄송합니다. 연동 설정 화면에 표시되는 오류 번호를 알려주시겠어요?" },
      { at: ago(3, 20), kind: "message", text: "E-407이라고 나옵니다. 오늘 출고 마감이 얼마 남지 않아 빨리 확인 부탁드립니다." },
    ],
  },
  {
    id: "CS-1045", title: "12월 세금계산서를 다시 받고 싶어요", channel: "이메일", customer: "C-204", assignee: "A-01", status: "open", updatedAt: ago(4, 10),
    entries: [
      { at: ago(5, 15), kind: "message", text: "사업자 등록번호가 바뀌어 12월 세금계산서를 새 번호로 다시 받아야 합니다." },
      { at: ago(5), kind: "taken", by: "A-01" },
      { at: ago(4, 10), kind: "memo", by: "A-01", text: "새 사업자등록증을 이메일로 받았습니다." },
    ],
  },
  {
    id: "CS-1041", title: "배송 기사용 계정을 추가하는 방법", channel: "전화", customer: "C-202", assignee: "A-01", status: "waiting", updatedAt: ago(days, 10),
    entries: [
      { at: ago(days, 32), kind: "message", text: "배송 기사 12명이 배차만 볼 수 있는 계정이 필요합니다." },
      { at: ago(days, 32), kind: "taken", by: "A-01" },
      { at: ago(days, 10), kind: "reply", by: "A-01", text: "구성원 메뉴에서 ‘조회 전용’ 역할로 초대하면 됩니다. 추가할 분들의 이메일을 보내주시면 한꺼번에 등록해 드리겠습니다." },
    ],
  },
  {
    id: "CS-1039", title: "대량 배차 등록이 느립니다", channel: "채팅", customer: "C-202", assignee: "A-02", status: "open", updatedAt: ago(0, 40),
    entries: [
      { at: ago(1, 10), kind: "message", text: "배차 500건을 올리면 10분 넘게 걸립니다." },
      { at: ago(1, 5), kind: "taken", by: "A-01" },
      { at: ago(0, 40), kind: "transfer", by: "A-01", to: "A-02", reason: "기술 확인 필요", text: "300건 이하로 나누면 정상 속도라고 합니다." },
    ],
  },
  {
    id: "CS-1022", title: "연동할 쇼핑몰을 추가하고 싶어요", channel: "이메일", customer: "C-201", assignee: "A-01", status: "done", updatedAt: ago(8 * days),
    entries: [
      { at: ago(8 * days, 200), kind: "message", text: "지금 쓰는 쇼핑몰 외에 한 곳을 더 연결할 수 있나요?" },
      { at: ago(8 * days, 190), kind: "taken", by: "A-01" },
      { at: ago(8 * days, 170), kind: "reply", by: "A-01", text: "비즈니스 요금제에서는 세 곳까지 연결할 수 있습니다. 연동 메뉴에서 ‘쇼핑몰 추가’를 눌러주세요." },
      { at: ago(8 * days), kind: "done", by: "A-01" },
    ],
  },
  {
    id: "CS-1009", title: "카드 결제가 두 번 되었습니다", channel: "전화", customer: "C-201", assignee: "A-03", status: "done", updatedAt: ago(24 * days),
    entries: [
      { at: ago(24 * days, 980), kind: "message", text: "12월 이용료가 두 번 결제되었습니다." },
      { at: ago(24 * days, 970), kind: "taken", by: "A-03" },
      { at: ago(24 * days, 5), kind: "reply", by: "A-03", text: "중복된 결제를 취소했습니다. 카드사에 따라 3~5일 뒤에 환불됩니다." },
      { at: ago(24 * days), kind: "done", by: "A-03" },
    ],
  },
];
