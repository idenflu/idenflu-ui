import type { RichTextDocument } from "@idenflu/idf-ui-react";
import { dateOf } from "../shared/format";
import { drawFloorPlan } from "./picture";

export type PostStatus = "draft" | "scheduled" | "published";
export type PostInput = { title: string; category: string; body: RichTextDocument };
export type PostEvent = { id: string; at: string; by: string; text: string };
export type Post = PostInput & {
  id: string;
  status: PostStatus;
  /** 예약했을 때만 있습니다. YYYY-MM-DDTHH:mm 형식이며 서비스가 정한 한 시간대를 따릅니다. */
  scheduledAt: string | null;
  publishedAt: string | null;
  updatedAt: string;
  /** 저장할 때마다 늘어납니다. 오래된 화면의 저장을 막습니다. */
  version: number;
  /** 최근 기록이 앞에 옵니다. */
  events: PostEvent[];
};
/** 예약할 때마다 하나씩 생기는 작업입니다. 예약을 바꾸거나 취소해도 남아 있다가 실행할 때 유효한지 확인합니다. */
export type Job = { id: string; postId: string; runAt: string };
export type RunResult = "published" | "cancelled" | "moved" | "duplicate";
export type Run = { id: string; at: string; jobId: string; title: string; runAt: string; result: RunResult };

/** 화면을 보고 있는 작성자입니다. 실제 앱에서는 로그인한 사람입니다. */
export const me = "김서연";
export const categories = ["공지", "점검", "행사"].map((value) => ({ value, label: value }));
export const emptyPost = (): PostInput => ({ title: "", category: categories[0].value, body: { blocks: [] } });

/** 예제 시각은 오늘 09:00에서 시작하고 버튼을 눌러야만 흐릅니다. */
export const startTime = () => `${dateOf(new Date())}T09:00`;
/** 시간대 변환 없이 분만 더합니다. */
export function addMinutes(value: string, minutes: number) {
  const date = new Date(`${value}:00Z`);
  date.setUTCMinutes(date.getUTCMinutes() + minutes);
  return date.toISOString().slice(0, 16);
}

const text = (value: string) => [{ text: value }];
export function createPosts(): { posts: Post[]; jobs: Job[] } {
  const start = startTime(), at = (days: number, hours = 0) => addMinutes(start, days * 1440 + hours * 60);
  const event = (id: string, order: number, time: string, value: string): PostEvent => ({ id: `${id}-${order}`, at: time, by: me, text: value });
  const posts: Post[] = [
    {
      id: "P-104", title: "새해 연휴 고객센터 운영 안내", category: "공지", status: "draft", scheduledAt: null, publishedAt: null, updatedAt: at(-1, 6), version: 1,
      body: { blocks: [
        { type: "paragraph", content: [{ text: "연휴 기간에는 " }, { text: "채팅 상담만", bold: true }, { text: " 운영합니다." }] },
        { type: "listItem", list: "bullet", depth: 0, content: text("전화 상담: 연휴 다음 영업일부터") },
        { type: "listItem", list: "bullet", depth: 0, content: text("채팅 상담: 매일 10시부터 16시까지") },
      ] },
      events: [event("P-104", 1, at(-1, 6), "초안 저장")],
    },
    {
      id: "P-103", title: "본관 1층 출입구 공사 안내", category: "공지", status: "scheduled", scheduledAt: at(0, 2), publishedAt: null, updatedAt: at(-1, 3), version: 2,
      body: { blocks: [
        { type: "paragraph", content: text("공사 기간에는 동쪽 출입구를 이용해주세요.") },
        { type: "image", src: drawFloorPlan(), alt: "본관 1층 안내도. 공사 중인 정문 대신 건물 오른쪽의 동쪽 출입구를 이용합니다." },
        { type: "heading", level: 2, content: text("이용 방법") },
        { type: "paragraph", content: text("동쪽 출입구에서 안내 표지를 따라오면 승강기로 이어집니다.") },
      ] },
      events: [event("P-103", 2, at(-1, 3), `${at(0, 2).replace("T", " ")} 게시로 예약`), event("P-103", 1, at(-2, 5), "초안 저장")],
    },
    {
      id: "P-102", title: "시스템 정기 점검 안내", category: "점검", status: "published", scheduledAt: null, publishedAt: at(-3, 1), updatedAt: at(-3, 1), version: 2,
      body: { blocks: [
        { type: "paragraph", content: text("점검하는 동안 일부 기능을 이용할 수 없습니다.") },
        { type: "table", headerRow: true, rows: [[text("대상"), text("이용 제한")], [text("결제"), text("01:00–02:00")], [text("알림"), text("01:00–01:30")]] },
      ] },
      events: [event("P-102", 2, at(-3, 1), "게시"), event("P-102", 1, at(-4, 2), "초안 저장")],
    },
  ];
  return { posts, jobs: [{ id: "J-1", postId: "P-103", runAt: at(0, 2) }] };
}
