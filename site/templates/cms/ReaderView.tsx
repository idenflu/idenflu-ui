import { Heading, richTextToHtml } from "@idenflu/idf-ui-react";
import type { PostInput } from "./data";
import { showTime } from "./rules";

/**
 * 독자가 보는 모습입니다. richTextToHtml은 글자와 속성을 이스케이프하고 허용한 태그와 주소만 남기므로 결과를 그대로
 * 표시합니다. 편집기를 거치지 않은 HTML은 이 방식으로 표시하지 마세요.
 */
export function ReaderView({ post, date }: { post: PostInput; date: string }) {
  return (
    <article className="cms-reader" aria-label="독자 화면">
      <p className="app-note">{post.category} · {date === "게시 전" ? date : showTime(date)}</p>
      <Heading as="h2" size="lg">{post.title.trim() || "제목이 없습니다"}</Heading>
      {post.body.blocks.length
        ? <div className="cms-body" dangerouslySetInnerHTML={{ __html: richTextToHtml(post.body) }} />
        : <p className="app-note">본문이 없습니다.</p>}
    </article>
  );
}
