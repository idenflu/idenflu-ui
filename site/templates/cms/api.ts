import { Rejection, respond } from "../shared/server";
import { addMinutes, createPosts, me, startTime, type Job, type Post, type PostInput, type Run } from "./data";
import { checkPost, checkSchedule, showTime, type Issues } from "./rules";

export type Site = { now: string; posts: Post[]; runs: Run[] };
export type Saved = { id: string; site: Site };

/** 화면의 검사를 지나쳐도 서버가 같은 규칙을 다시 확인합니다. */
const verify = (issues: Issues) => {
  const [issue] = Object.entries(issues);
  if (issue) throw new Rejection(issue[1], issue[0]);
};
const readAsDataUrl = (file: File, signal: AbortSignal) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error);
  signal.addEventListener("abort", () => reader.abort(), { once: true });
  reader.onabort = () => reject(new Error("요청 취소"));
  reader.readAsDataURL(file);
});

/**
 * 화면이 사용하는 요청 목록입니다. 저장한 뒤에는 최신 목록을 반환합니다. 실제 앱에서는 함수 안을 fetch 호출로 바꾸고,
 * 예약 실행은 화면이 아니라 서버의 작업 큐에 맡기세요.
 */
export function createCmsApi(empty: boolean) {
  const first = empty ? { posts: [], jobs: [] } : createPosts();
  let posts: Post[] = first.posts, now = startTime();
  const jobs: Job[] = [...first.jobs], runs: Run[] = [];
  let sequence = 104;

  const site = (): Site => ({ now, posts, runs });
  const change = (post: Post, next: Partial<Post>, text: string, by = me) => {
    const changed: Post = { ...post, ...next, updatedAt: now, version: post.version + 1, events: [{ id: `${post.id}-${post.events.length + 1}`, at: now, by, text }, ...post.events] };
    posts = posts.some((item) => item.id === post.id) ? posts.map((item) => (item.id === post.id ? changed : item)) : [changed, ...posts];
    return { id: post.id, site: site() };
  };
  /** 아직 저장하지 않은 글이면 새로 만듭니다. 게시한 글과 다른 화면에서 바꾼 글은 덮어쓰지 않습니다. */
  const editing = (id: string | null, version: number): Post => {
    if (!id) {
      return { id: `P-${(sequence += 1)}`, title: "", category: "", body: { blocks: [] }, status: "draft", scheduledAt: null, publishedAt: null, updatedAt: now, version: 0, events: [] };
    }
    const post = posts.find((item) => item.id === id);
    if (!post) throw new Rejection("없는 글입니다. 목록에서 다시 열어주세요.");
    if (post.status === "published") throw new Rejection("이미 게시한 글입니다. 목록에서 다시 열어 확인해주세요.");
    if (post.version !== version) throw new Rejection("다른 화면에서 먼저 바꾼 글입니다. 목록에서 다시 열어주세요.");
    return post;
  };
  const clean = (input: PostInput): PostInput => ({ title: input.title.trim(), category: input.category, body: input.body });

  /** 예약한 작업 하나를 실행합니다. 지금도 유효한 예약인지 확인하므로 몇 번 실행해도 한 번만 게시합니다. */
  const run = (job: Job) => {
    const post = posts.find((item) => item.id === job.postId)!;
    const result = post.status === "published" ? "duplicate" : post.status === "draft" ? "cancelled" : post.scheduledAt !== job.runAt ? "moved" : "published";
    if (result === "published") change(post, { status: "published", publishedAt: job.runAt, scheduledAt: null }, "예약한 시각에 게시", "예약 작업");
    runs.unshift({ id: `R-${runs.length + 1}`, at: now, jobId: job.id, title: post.title, runAt: job.runAt, result });
  };

  return {
    site: (signal: AbortSignal) => respond("read", site, signal),

    /** 이미지는 글과 따로 올립니다. 하나가 실패해도 작성한 글과 먼저 올린 이미지는 그대로입니다. */
    upload: async (file: File, signal: AbortSignal) => {
      const src = await readAsDataUrl(file, signal);
      // 대체 텍스트는 파일 이름으로 채우지 않습니다. 게시하기 전에 작성자가 적습니다.
      return respond("write", () => ({ src, alt: "" }), signal);
    },

    saveDraft: (id: string | null, version: number, input: PostInput) => respond("write", () => {
      const post = editing(id, version);
      if (post.status !== "draft") throw new Rejection("예약한 글입니다. ‘예약 변경’으로 저장하거나 예약을 취소해주세요.");
      return change(post, clean(input), "초안 저장");
    }),

    publish: (id: string | null, version: number, input: PostInput) => respond("write", () => {
      verify(checkPost(input));
      return change(editing(id, version), { ...clean(input), status: "published", publishedAt: now, scheduledAt: null }, "게시");
    }),

    /** 처음 예약할 때와 예약을 바꿀 때 함께 씁니다. 내용과 시각을 한 번에 저장합니다. */
    schedule: (id: string | null, version: number, input: PostInput, at: string | null) => respond("write", () => {
      verify({ ...checkPost(input), ...checkSchedule(at, now) });
      const post = editing(id, version);
      const saved = change(post, { ...clean(input), status: "scheduled", scheduledAt: at }, `${showTime(at!)} 게시로 예약${post.status === "scheduled" ? " 변경" : ""}`);
      if (post.scheduledAt !== at) jobs.push({ id: `J-${jobs.length + 1}`, postId: post.id, runAt: at! });
      return saved;
    }),

    cancelSchedule: (id: string, version: number) => respond("write", () => {
      const post = editing(id, version);
      if (post.status !== "scheduled") throw new Rejection("예약한 글이 아닙니다.");
      return change(post, { status: "draft", scheduledAt: null }, "예약 취소");
    }),

    /** 예제에만 있는 기능입니다. 예제 시각을 옮기고 그사이 시각이 된 작업을 실행합니다. */
    advance: (minutes: number): Site => {
      const before = now, after = addMinutes(now, minutes);
      for (const job of jobs.filter((item) => item.runAt > before && item.runAt <= after).sort((a, b) => a.runAt.localeCompare(b.runAt))) {
        now = job.runAt;
        run(job);
      }
      now = after;
      return structuredClone(site());
    },
    /** 예제에만 있는 기능입니다. 작업 큐가 이미 실행한 작업을 다시 보낸 상황을 만듭니다. */
    runAgain: (): Site => {
      for (const job of jobs.filter((item) => item.runAt <= now)) run(job);
      return structuredClone(site());
    },
  };
}

export type CmsApi = ReturnType<typeof createCmsApi>;
