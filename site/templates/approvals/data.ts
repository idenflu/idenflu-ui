export type DocumentType = "expense" | "purchase" | "leave";
/** 화면에서 입력하는 값입니다. 아직 입력하지 않은 금액과 날짜는 null입니다. */
export type DocumentValues = {
  type: DocumentType;
  title: string;
  /** 지출 결의와 구매 품의에만 있습니다. */
  amount: string | null;
  /** 휴가 신청에만 있습니다. */
  period: readonly [string | null, string | null];
  body: string;
  /** 결재할 순서대로 적은 사람의 ID입니다. 아직 고르지 않은 자리는 빈 문자열입니다. */
  approvers: string[];
};
export type HistoryItem = { at: string; by: string; action: "submitted" | "resubmitted" | "approved" | "rejected"; comment?: string };
export type ApprovalDocument = DocumentValues & {
  id: string;
  author: string;
  status: "draft" | "pending" | "approved" | "rejected";
  /** 이번 상신에서 승인을 마친 결재자 수입니다. 다시 상신하면 0부터 시작합니다. */
  approvedCount: number;
  updatedAt: string;
  /** 오래된 순서입니다. 다시 상신해도 앞선 이력을 남깁니다. */
  history: HistoryItem[];
};

export const documentTypes: Record<DocumentType, string> = { expense: "지출 결의", purchase: "구매 품의", leave: "휴가 신청" };
export const people = [
  { value: "U-01", label: "이도현", description: "플랫폼팀 팀장" },
  { value: "U-02", label: "김서연", description: "플랫폼팀" },
  { value: "U-03", label: "윤지호", description: "재무팀 팀장" },
  { value: "U-04", label: "정유진", description: "경영지원실장" },
];

export const createValues = (): DocumentValues => ({ type: "expense", title: "", amount: null, period: [null, null], body: "", approvers: [""] });

export const documents: ApprovalDocument[] = [
  {
    ...createValues(), id: "AP-2026-119", author: "U-01", status: "draft", approvedCount: 0, updatedAt: "2026-12-26 17:40", history: [],
    type: "purchase", title: "재택근무 장비 구매", body: "신규 입사자 2명에게 지급할 노트북 거치대와 키보드입니다.",
  },
  {
    ...createValues(), id: "AP-2026-118", author: "U-02", status: "pending", approvedCount: 0, updatedAt: "2026-12-26 16:20",
    type: "expense", title: "12월 고객사 방문 교통비", amount: "186400", approvers: ["U-01", "U-03"],
    body: "판교와 인천 고객사를 다섯 차례 방문하며 쓴 택시비와 주차비입니다. 영수증은 경비 시스템에 올렸습니다.",
    history: [{ at: "2026-12-26 16:20", by: "U-02", action: "submitted" }],
  },
  {
    ...createValues(), id: "AP-2026-117", author: "U-02", status: "pending", approvedCount: 0, updatedAt: "2026-12-26 11:05",
    type: "leave", title: "연차 휴가", period: ["2026-12-30", "2026-12-31"], approvers: ["U-01"], body: "휴가 중 급한 문의는 플랫폼팀 공용 채널로 부탁드립니다.",
    history: [{ at: "2026-12-26 11:05", by: "U-02", action: "submitted" }],
  },
  {
    ...createValues(), id: "AP-2026-116", author: "U-01", status: "pending", approvedCount: 0, updatedAt: "2026-12-24 15:30",
    type: "expense", title: "플랫폼팀 워크숍 대관료", amount: "440000", approvers: ["U-04"], body: "1월 8일 워크숍에서 쓸 회의 공간을 하루 빌립니다. 참석 인원은 11명입니다.",
    history: [{ at: "2026-12-24 15:30", by: "U-01", action: "submitted" }],
  },
  {
    ...createValues(), id: "AP-2026-115", author: "U-03", status: "pending", approvedCount: 1, updatedAt: "2026-12-24 14:12",
    type: "purchase", title: "결산용 모니터 4대 구매", amount: "1960000", approvers: ["U-04", "U-01"], body: "연말 결산 기간에 재무팀이 쓸 27형 모니터 4대입니다. 기존 장비는 총무팀에 반납합니다.",
    history: [
      { at: "2026-12-24 10:02", by: "U-03", action: "submitted" },
      { at: "2026-12-24 14:12", by: "U-04", action: "approved", comment: "플랫폼팀에서 사양을 확인한 뒤 진행해주세요." },
    ],
  },
  {
    ...createValues(), id: "AP-2026-112", author: "U-01", status: "rejected", approvedCount: 1, updatedAt: "2026-12-23 18:02",
    type: "purchase", title: "디자인 도구 연간 구독", amount: "3240000", approvers: ["U-04", "U-03"], body: "현재 월 단위로 쓰는 디자인 도구를 연간 구독으로 바꿉니다. 좌석은 9개입니다.",
    history: [
      { at: "2026-12-22 09:40", by: "U-01", action: "submitted" },
      { at: "2026-12-22 13:15", by: "U-04", action: "approved" },
      { at: "2026-12-23 18:02", by: "U-03", action: "rejected", comment: "견적서 금액과 신청 금액이 다릅니다. 부가가치세를 포함해 다시 올려주세요." },
    ],
  },
  {
    ...createValues(), id: "AP-2026-104", author: "U-02", status: "approved", approvedCount: 1, updatedAt: "2026-12-18 10:25",
    type: "expense", title: "11월 서버 모니터링 이용료", amount: "275000", approvers: ["U-01"], body: "11월 한 달 이용료입니다.",
    history: [
      { at: "2026-12-17 17:50", by: "U-02", action: "submitted" },
      { at: "2026-12-18 10:25", by: "U-01", action: "approved" },
    ],
  },
];
