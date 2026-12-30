import * as React from "react";
import { Button, Chip, EmptyState, Heading, Segmented } from "@idenflu/idf-ui-react";
import type { Post, PostStatus } from "./data";
import { showTime, statuses, titleOf } from "./rules";

export type PostFilter = "all" | PostStatus;
const filters: { value: PostFilter; label: string }[] = [{ value: "all", label: "전체" }, ...(Object.keys(statuses) as PostStatus[]).map((value) => ({ value, label: statuses[value].label }))];

const timeOf = (post: Post) => (post.status === "published" ? `${showTime(post.publishedAt!)} 게시` : post.status === "scheduled" ? `${showTime(post.scheduledAt!)} 게시 예정` : `${showTime(post.updatedAt)} 저장`);

export function PostList({ posts, filter, onFilterChange, returned, onReturned, onOpen, onCreate }: {
  posts: Post[];
  filter: PostFilter;
  onFilterChange: (filter: PostFilter) => void;
  returned: string | null;
  onReturned: () => void;
  onOpen: (id: string) => void;
  onCreate: () => void;
}) {
  const heading = React.useRef<HTMLHeadingElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  // 보던 글이 목록에 남아 있으면 그 글에서, 상태가 바뀌어 빠졌으면 목록 제목에서 이어 갑니다.
  React.useEffect(() => {
    if (!returned) return;
    (list.current?.querySelector<HTMLElement>(`[data-post="${returned}"]`) ?? heading.current)?.focus();
    onReturned();
  }, [returned, onReturned]);
  const shown = posts.filter((post) => filter === "all" || post.status === filter);
  const label = filters.find((item) => item.value === filter)!.label;
  return (
    <section className="app-stack" aria-labelledby="cms-list-title">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="cms-list-title" ref={heading} tabIndex={-1}>{label} {shown.length}건</Heading>
        <Segmented label="게시 상태" size="sm" value={filter} options={filters} onValueChange={(value) => onFilterChange(value as PostFilter)} />
      </div>
      {shown.length === 0 ? (
        posts.length === 0
          ? <EmptyState titleAs="p" title="작성한 공지가 없습니다" description="초안으로 저장하고 준비되면 게시하거나 예약합니다." actions={<Button onClick={onCreate}>첫 공지 작성</Button>} />
          : <EmptyState titleAs="p" title={`${label} 상태의 공지가 없습니다`} description="다른 상태를 골라 확인하세요." />
      ) : (
        <ul className="cms-list" ref={list}>
          {shown.map((post) => (
            <li key={post.id}>
              <div>
                <button type="button" className="app-text-button" data-post={post.id} onClick={() => onOpen(post.id)}>{titleOf(post)}</button>
                <span className="app-sub">{post.category} · {timeOf(post)}</span>
              </div>
              <Chip size="sm" color={statuses[post.status].color}>{statuses[post.status].label}</Chip>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
