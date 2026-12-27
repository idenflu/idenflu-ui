import { dateOf } from "../shared/format";

export type NoticeKind = "approval" | "mention" | "due" | "change";
export type Notice = {
  id: string;
  kind: NoticeKind;
  title: string;
  detail: string;
  from: string;
  at: string;
  read: boolean;
  /** 관련 업무의 번호입니다. */
  work: string;
};
export type Comment = { id: string; author: string; at: string; text: string };
export type Work = {
  id: string;
  kind: "approval" | "task";
  title: string;
  requester: string;
  owner: string;
  dueOn: string;
  detail: string;
  done: boolean;
  comments: Comment[];
};

export const me = "김서연";
export const noticeKinds: Record<NoticeKind, string> = { approval: "결재", mention: "언급", due: "마감", change: "변경" };

/** 언제 열어도 오늘과 어제의 알림이 있도록 지금을 기준으로 시각을 만듭니다. */
const ago = (minutes: number) => {
  const date = new Date(Date.now() - minutes * 60000);
  return `${dateOf(date)} ${date.toTimeString().slice(0, 5)}`;
};
const day = 24 * 60;
const dayAfter = (days: number) => dateOf(new Date(Date.now() + days * day * 60000));

export const createWorks = (): Work[] => [
  {
    id: "W-318", kind: "approval", title: "1월 온라인 광고비 집행", requester: "박정민", owner: me, dueOn: dayAfter(0), done: false,
    detail: "검색 광고 3,200,000원과 영상 광고 1,800,000원을 집행합니다. 지난달보다 400,000원 늘었습니다.",
    comments: [{ id: "c1", author: "박정민", at: ago(12), text: "영상 광고는 신제품 공개일에 맞춰 1월 셋째 주에만 집행합니다." }],
  },
  {
    id: "W-317", kind: "task", title: "신제품 상세 페이지 문구 검토", requester: "이준호", owner: me, dueOn: dayAfter(2), done: false,
    detail: "제품 특징 세 가지와 구매 전 확인할 내용을 검토합니다. 용량 표기는 포장 문구와 같아야 합니다.",
    comments: [
      { id: "c2", author: "이준호", at: ago(95), text: "첫 문단을 두 문장으로 줄였습니다." },
      { id: "c3", author: "최은서", at: ago(48), text: "@김서연 두 번째 특징에 시험 조건을 함께 적어도 될까요?" },
    ],
  },
  {
    id: "W-315", kind: "approval", title: "물류센터 야간 작업 인력 충원", requester: "정하준", owner: me, dueOn: dayAfter(1), done: false,
    detail: "설 선물 출고가 몰리는 3주 동안 야간 작업자 6명을 더 배치합니다. 예상 비용은 9,600,000원입니다.",
    comments: [],
  },
  {
    id: "W-312", kind: "task", title: "거래처 단가표 갱신", requester: "조예나", owner: me, dueOn: dayAfter(0), done: false,
    detail: "1월부터 바뀌는 원재료 단가를 거래처 18곳의 단가표에 반영합니다.",
    comments: [{ id: "c4", author: "조예나", at: ago(day + 130), text: "바뀐 단가는 첨부 메일로 보냈습니다." }],
  },
  {
    id: "W-309", kind: "task", title: "고객 문의 답변 양식 정리", requester: "최은서", owner: "이준호", dueOn: dayAfter(5), done: false,
    detail: "배송, 교환, 환불 문의에 쓰는 답변 양식을 하나로 모읍니다.",
    comments: [{ id: "c5", author: "이준호", at: ago(day + 300), text: "@김서연 환불 기한은 7일로 통일해 적겠습니다." }],
  },
  {
    id: "W-304", kind: "approval", title: "사무실 정수기 교체", requester: "강지우", owner: me, dueOn: dayAfter(-3), done: true,
    detail: "4층과 5층 정수기를 교체합니다. 월 이용료는 그대로입니다.", comments: [],
  },
];

export const createNotices = (): Notice[] => [
  { id: "N-12", kind: "approval", title: "1월 온라인 광고비 집행", detail: "승인을 요청했습니다.", from: "박정민", at: ago(12), read: false, work: "W-318" },
  { id: "N-11", kind: "mention", title: "신제품 상세 페이지 문구 검토", detail: "두 번째 특징에 시험 조건을 함께 적어도 될까요?", from: "최은서", at: ago(48), read: false, work: "W-317" },
  { id: "N-10", kind: "due", title: "거래처 단가표 갱신", detail: "오늘까지 마쳐야 합니다.", from: "일정", at: ago(70), read: false, work: "W-312" },
  { id: "N-9", kind: "change", title: "신제품 상세 페이지 문구 검토", detail: "첫 문단을 고쳤습니다.", from: "이준호", at: ago(95), read: true, work: "W-317" },
  { id: "N-8", kind: "approval", title: "물류센터 야간 작업 인력 충원", detail: "승인을 요청했습니다.", from: "정하준", at: ago(day + 40), read: false, work: "W-315" },
  { id: "N-7", kind: "change", title: "거래처 단가표 갱신", detail: "바뀐 단가를 메일로 보냈습니다.", from: "조예나", at: ago(day + 130), read: true, work: "W-312" },
  { id: "N-6", kind: "mention", title: "고객 문의 답변 양식 정리", detail: "환불 기한은 7일로 통일해 적겠습니다.", from: "이준호", at: ago(day + 300), read: true, work: "W-309" },
  // 알림을 보낸 뒤에 업무가 삭제된 경우입니다.
  { id: "N-5", kind: "change", title: "봄 기획전 일정 조율", detail: "시작일을 바꿨습니다.", from: "윤태오", at: ago(3 * day), read: false, work: "W-306" },
  { id: "N-4", kind: "due", title: "사무실 정수기 교체", detail: "내일까지 결재해야 합니다.", from: "일정", at: ago(4 * day), read: true, work: "W-304" },
  { id: "N-3", kind: "approval", title: "사무실 정수기 교체", detail: "승인을 요청했습니다.", from: "강지우", at: ago(5 * day), read: true, work: "W-304" },
];
