import { Link, Timeline, type TimelineItem } from "@idenflu/idf-ui-react";

const approval: TimelineItem[] = [
  { id: "request-1", title: "승인 요청", time: "11월 9일 10:00", dateTime: "2026-11-09T10:00:00+09:00", actor: "요청자 김서연", status: "요청", color: "info", description: "11월 정산 지급을 요청합니다." },
  { id: "reject-1", title: "반려", time: "11월 9일 15:20", dateTime: "2026-11-09T15:20:00+09:00", actor: "승인자 박지훈", status: "반려", color: "danger", description: "증빙 파일이 빠졌습니다. 세금계산서를 첨부한 뒤 다시 요청해 주세요." },
  {
    id: "request-2", title: "재요청", time: "11월 10일 09:30", dateTime: "2026-11-10T09:30:00+09:00", actor: "요청자 김서연", status: "요청", color: "info",
    description: "세금계산서를 첨부했습니다.",
    action: <Link href="#/components/timeline?section=timeline-approval-title">첨부 내역 보기</Link>,
  },
  { id: "approve-1", title: "승인", time: "11월 10일 11:05", dateTime: "2026-11-10T11:05:00+09:00", actor: "승인자 박지훈", status: "승인", color: "success" },
];

export function ApprovalTimeline() {
  return <Timeline aria-label="지급 승인 내역" items={approval} />;
}
