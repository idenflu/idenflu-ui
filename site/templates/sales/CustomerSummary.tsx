import { CalendarClockIcon, KeyboardArrowRightIcon } from "@idenflu/idf-ui-react/icons";
import { dateOf, won } from "../shared/format";
import type { Deal } from "./data";
import { isOpen, repName, totalsOf } from "./rules";

/** 고객을 바꿔도 같은 기준으로 비교하도록 진행 중인 기회만 합산합니다. */
export function CustomerSummary({ deals, onOpen }: { deals: Deal[]; onOpen: (id: string) => void }) {
  const { open, byStage } = totalsOf(deals);
  const today = dateOf(new Date());
  const upcoming = deals.filter((item) => isOpen(item.columnId) && item.next)
    .sort((a, b) => a.next!.on.localeCompare(b.next!.on))[0];
  return (
    <>
      <dl className="sal-figures">
        <div><dt>진행 중인 기회</dt><dd>{open.count}건</dd></div>
        <div><dt>예상 금액</dt><dd>{won(open.amount)}</dd></div>
        <div><dt>수주 금액</dt><dd>{won(byStage.won.amount)}</dd></div>
      </dl>
      {upcoming?.next && (
        <button type="button" className="sal-upcoming" data-deal={upcoming.id} onClick={() => onOpen(upcoming.id)}>
          <CalendarClockIcon />
          <span>
            <span className="sal-due" data-late={upcoming.next.on < today || undefined}>
              {upcoming.next.on < today ? "기한 지남" : "다음 활동"} · {upcoming.next.on}
            </span>
            <strong>{upcoming.next.text}</strong>
            <span className="dim">{upcoming.title} · {repName(upcoming.assigneeId)}</span>
          </span>
          <KeyboardArrowRightIcon />
        </button>
      )}
    </>
  );
}
