export type Customer = { id: string; name: string; company: string; plan: string; phone: string; email: string; note?: string };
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

export const tickets: Ticket[] = [
  {
    id: "CS-1048", title: "직원 초대 메일이 오지 않아요", channel: "이메일", customer: "C-203", assignee: null, status: "new", updatedAt: "2026-12-26 17:42",
    entries: [{ at: "2026-12-26 17:42", kind: "message", text: "새로 온 직원 두 명에게 초대를 보냈는데 메일이 도착하지 않습니다. 스팸함에도 없습니다." }],
  },
  {
    id: "CS-1047", title: "주문 내역 연동이 중간에 멈춥니다", channel: "채팅", customer: "C-201", assignee: "A-01", status: "open", updatedAt: "2026-12-26 16:58",
    entries: [
      { at: "2026-12-26 15:30", kind: "message", text: "오늘 오전부터 쇼핑몰 주문이 절반만 들어옵니다. 어제까지는 문제가 없었습니다." },
      { at: "2026-12-26 15:41", kind: "taken", by: "A-01" },
      { at: "2026-12-26 15:52", kind: "reply", by: "A-01", text: "불편을 드려 죄송합니다. 연동 설정 화면에 표시되는 오류 번호를 알려주시겠어요?" },
      { at: "2026-12-26 16:58", kind: "message", text: "E-407이라고 나옵니다. 오늘 출고 마감이 6시라 빨리 확인 부탁드립니다." },
    ],
  },
  {
    id: "CS-1045", title: "12월 세금계산서를 다시 받고 싶어요", channel: "이메일", customer: "C-204", assignee: "A-01", status: "open", updatedAt: "2026-12-26 14:20",
    entries: [
      { at: "2026-12-26 11:05", kind: "message", text: "사업자 등록번호가 바뀌어 12월 세금계산서를 새 번호로 다시 받아야 합니다." },
      { at: "2026-12-26 11:20", kind: "taken", by: "A-01" },
      { at: "2026-12-26 14:20", kind: "memo", by: "A-01", text: "새 사업자등록증을 이메일로 받았습니다." },
    ],
  },
  {
    id: "CS-1041", title: "배송 기사용 계정을 추가하는 방법", channel: "전화", customer: "C-202", assignee: "A-01", status: "waiting", updatedAt: "2026-12-25 16:10",
    entries: [
      { at: "2026-12-25 15:48", kind: "message", text: "배송 기사 12명이 배차만 볼 수 있는 계정이 필요합니다." },
      { at: "2026-12-25 15:48", kind: "taken", by: "A-01" },
      { at: "2026-12-25 16:10", kind: "reply", by: "A-01", text: "구성원 메뉴에서 ‘조회 전용’ 역할로 초대하면 됩니다. 추가할 분들의 이메일을 보내주시면 한꺼번에 등록해 드리겠습니다." },
    ],
  },
  {
    id: "CS-1039", title: "대량 배차 등록이 느립니다", channel: "채팅", customer: "C-202", assignee: "A-02", status: "open", updatedAt: "2026-12-25 11:36",
    entries: [
      { at: "2026-12-25 10:12", kind: "message", text: "배차 500건을 올리면 10분 넘게 걸립니다." },
      { at: "2026-12-25 10:20", kind: "taken", by: "A-01" },
      { at: "2026-12-25 11:36", kind: "transfer", by: "A-01", to: "A-02", reason: "기술 확인 필요", text: "300건 이하로 나누면 정상 속도라고 합니다." },
    ],
  },
  {
    id: "CS-1022", title: "연동할 쇼핑몰을 추가하고 싶어요", channel: "이메일", customer: "C-201", assignee: "A-01", status: "done", updatedAt: "2026-12-18 13:25",
    entries: [
      { at: "2026-12-18 10:02", kind: "message", text: "지금 쓰는 쇼핑몰 외에 한 곳을 더 연결할 수 있나요?" },
      { at: "2026-12-18 10:10", kind: "taken", by: "A-01" },
      { at: "2026-12-18 10:31", kind: "reply", by: "A-01", text: "비즈니스 요금제에서는 세 곳까지 연결할 수 있습니다. 연동 메뉴에서 ‘쇼핑몰 추가’를 눌러주세요." },
      { at: "2026-12-18 13:25", kind: "done", by: "A-01" },
    ],
  },
  {
    id: "CS-1009", title: "카드 결제가 두 번 되었습니다", channel: "전화", customer: "C-201", assignee: "A-03", status: "done", updatedAt: "2026-12-03 09:40",
    entries: [
      { at: "2026-12-02 17:15", kind: "message", text: "12월 이용료가 두 번 결제되었습니다." },
      { at: "2026-12-02 17:20", kind: "taken", by: "A-03" },
      { at: "2026-12-03 09:38", kind: "reply", by: "A-03", text: "중복된 결제를 취소했습니다. 카드사에 따라 3~5일 뒤에 환불됩니다." },
      { at: "2026-12-03 09:40", kind: "done", by: "A-03" },
    ],
  },
];
