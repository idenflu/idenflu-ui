import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { createNotices, createWorks, me, type Notice, type Work } from "./data";

export type Desk = { notices: Notice[]; works: Work[] };

/** 업무를 처리하면 알림에도 결과가 보이므로 두 자료를 한 번에 반환합니다. */
export function createDeskApi(empty: boolean) {
  let notices: Notice[] = empty ? [] : createNotices();
  let works: Work[] = empty ? [] : createWorks();
  let sequence = 0;
  const desk = (): Desk => ({ notices, works });
  const patch = (id: string, change: (work: Work) => Partial<Work>) => {
    const work = works.find((item) => item.id === id);
    if (!work) throw new Rejection("삭제된 업무입니다. 업무 목록을 확인하세요.");
    works = works.map((item) => (item.id === id ? { ...item, ...change(item) } : item));
  };

  return {
    desk: (signal: AbortSignal) => respond("read", desk, signal),

    mark: (ids: readonly string[], read: boolean) => respond("write", () => {
      notices = notices.map((notice) => (ids.includes(notice.id) ? { ...notice, read } : notice));
      return desk();
    }),

    finish: (id: string) => respond("write", () => {
      patch(id, (work) => {
        if (work.done) throw new Rejection("이미 처리한 업무입니다.");
        return { done: true };
      });
      return desk();
    }),

    comment: (id: string, text: string) => respond("write", () => {
      patch(id, (work) => ({ comments: [...work.comments, { id: `new-${(sequence += 1)}`, author: me, at: now(), text }] }));
      return desk();
    }),
  };
}

export type DeskApi = ReturnType<typeof createDeskApi>;
