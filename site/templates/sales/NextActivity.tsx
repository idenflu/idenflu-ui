import { dateOf } from "../shared/format";
import type { FollowUp } from "./data";

/** 약속한 다음 활동입니다. 날짜가 지났으면 색이 아니라 글로도 알립니다. */
export function NextActivity({ next }: { next: FollowUp | null }) {
  if (!next) return <span className="sal-next">다음 활동 없음</span>;
  const late = next.on < dateOf(new Date());
  return <span className="sal-next" data-late={late || undefined}>{late && "지남 · "}<span className="app-number">{next.on}</span> {next.text}</span>;
}
