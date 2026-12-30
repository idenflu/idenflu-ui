import { isRichTextEmpty } from "@idenflu/idf-ui-react";
import type { PostInput, PostStatus, RunResult } from "./data";

export type Issues = Partial<Record<"title" | "body" | "scheduledAt", string>>;

export const statuses: Record<PostStatus, { label: string; color: "neutral" | "info" | "success" }> = {
  draft: { label: "초안", color: "neutral" },
  scheduled: { label: "예약", color: "info" },
  published: { label: "게시", color: "success" },
};
export const runResults: Record<RunResult, { label: string; color: "neutral" | "success" }> = {
  published: { label: "게시함", color: "success" },
  cancelled: { label: "취소한 예약이라 건너뜀", color: "neutral" },
  moved: { label: "바뀐 예약이라 건너뜀", color: "neutral" },
  duplicate: { label: "이미 게시해 건너뜀", color: "neutral" },
};
export const showTime = (value: string) => value.replace("T", " ");
export const titleOf = (post: { title: string }) => post.title.trim() || "제목 없는 초안";

/** 독자에게 보이기 전에 필요한 내용입니다. 초안은 비어 있어도 저장합니다. */
export function checkPost(input: PostInput): Issues {
  const issues: Issues = {};
  if (!input.title.trim()) issues.title = "제목을 입력해주세요.";
  // 안내 이미지만 올리면 글로 찾거나 읽을 수 없으므로 본문 글도 받습니다.
  const words = { blocks: input.body.blocks.filter((block) => block.type !== "image") };
  const unnamed = input.body.blocks.filter((block) => block.type === "image" && !block.alt.trim()).length;
  if (isRichTextEmpty(words)) issues.body = "본문을 입력해주세요.";
  else if (unnamed) issues.body = `대체 텍스트가 없는 이미지가 ${unnamed}장 있습니다. 이미지를 고르고 ‘이미지 편집’에서 입력해주세요.`;
  return issues;
}
export function checkSchedule(scheduledAt: string | null, now: string): Issues {
  if (!scheduledAt) return { scheduledAt: "예약할 날짜와 시각을 입력해주세요." };
  return scheduledAt <= now ? { scheduledAt: `지금(${showTime(now)}) 이후의 시각을 입력해주세요.` } : {};
}
