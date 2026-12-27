import * as React from "react";
import { Button, Chip, EmptyState, Heading, Segmented } from "@idenflu/idf-ui-react";
import { leaveTypes } from "./data";
import { DateNav } from "./DateNav";
import { dayLabel, durationLabel, spanLabel, timeLabel } from "./dates";
import { daysOn, needsCheck, openDays, personOf, shiftName, states, todayOf, type Day, type Snapshot } from "./rules";

export type RecordFilter = "day" | "open";

/** 상태와 지각·조퇴를 글로 적습니다. 지각한 날은 ‘정상’으로 표시하지 않습니다. */
export function DayChips({ item }: { item: Day }) {
  const { label, color } = states[item.state];
  return (
    <span className="app-row">
      {(item.state !== "done" || (!item.late && !item.early)) && <Chip size="sm" color={item.state === "done" && !item.plan ? "neutral" : color}>{item.state === "done" && !item.plan ? "배정 없음" : label}</Chip>}
      {item.late > 0 && <Chip size="sm" color="warning">지각 {durationLabel(item.late)}</Chip>}
      {item.early > 0 && <Chip size="sm" color="warning">조퇴 {durationLabel(item.early)}</Chip>}
    </span>
  );
}

export function PlanText({ item }: { item: Day }) {
  return (
    <span className="app-number">
      <span className="app-sub">{item.plan && item.shift ? `${shiftName(item.shift)} 근무` : "근무"}</span>
      {item.plan ? spanLabel(item.plan.start, item.plan.end) : item.leave && item.shift ? leaveTypes[item.leave.type] : "배정 없음"}
      {item.plan && item.leave && <span className="app-sub">{leaveTypes[item.leave.type]}</span>}
    </span>
  );
}

export function RecordText({ item }: { item: Day }) {
  const { record } = item;
  if (!record) return <span><span className="app-sub">기록</span><span aria-hidden="true">–</span><span className="app-hidden">없음</span></span>;
  return (
    <span className="app-number">
      <span className="app-sub">기록</span>
      {record.end === null ? `${timeLabel(record.start)} 출근` : spanLabel(record.start, record.end)}
      <span className="app-sub">{record.end !== null && `근무 ${durationLabel(item.worked)} · 휴게 ${record.rest}분`}{record.edits.length > 0 && `${record.end === null ? "" : " · "}수정함`}</span>
    </span>
  );
}

export function Records({ data, date, onDateChange, filter, onFilterChange, heading, onEdit, onLeave, onAssign }: {
  data: Snapshot;
  date: string;
  onDateChange: (date: string) => void;
  filter: RecordFilter;
  onFilterChange: (filter: RecordFilter) => void;
  heading: React.RefObject<HTMLHeadingElement | null>;
  onEdit: (person: string, date: string) => void;
  onLeave: (person: string, date: string) => void;
  onAssign: () => void;
}) {
  const today = todayOf(data), open = openDays(data), daily = filter === "day";
  const shown = daily ? daysOn(data, date) : open;
  return (
    <>
      <div className="att-toolbar">
        <Segmented label="보기" size="sm" value={filter} onValueChange={(value) => onFilterChange(value as RecordFilter)}
          options={[{ value: "day", label: "날짜별" }, { value: "open", label: `확인할 기록 ${open.length}` }]} />
        {daily && <DateNav unit="날" date={date} today={today} onDateChange={onDateChange} />}
      </div>
      <section className="app-stack" aria-labelledby="att-heading">
        <div className="app-section-head">
          <Heading as="h2" size="sm" id="att-heading" ref={heading} tabIndex={-1}>{daily ? `${dayLabel(date)}${date === today ? "(오늘)" : ""}` : "확인할 기록"} {shown.length}건</Heading>
          {daily && shown.some(needsCheck) && <span className="app-note att-flat">확인할 기록 {shown.filter(needsCheck).length}건</span>}
        </div>
        {shown.length === 0 ? (daily
          ? <EmptyState titleAs="p" title="근무와 출퇴근 기록이 없습니다" description="근무표에서 근무를 배정하거나, 배정 없이 일했다면 출퇴근을 추가하세요."
              actions={<Button variant="outline" color="secondary" onClick={onAssign}>근무표에서 배정</Button>} />
          : <EmptyState titleAs="p" title="확인할 기록이 없습니다" description="출근이나 퇴근 기록이 빠지면 여기에 모입니다." />
        ) : (
          <ul className="att-list" aria-label={daily ? `${dayLabel(date)} 출퇴근` : "확인할 기록"}>
            {shown.map((item) => {
              const { name, team } = personOf(data, item.person);
              // ‘확인할 기록’에서는 같은 사람이 여러 번 나올 수 있어 날짜까지 읽게 합니다.
              const target = daily ? name : `${name} ${dayLabel(item.date)}`;
              return (
                <li key={`${item.person} ${item.date}`}>
                  <div><strong>{name}</strong><span className="app-sub">{daily ? team : dayLabel(item.date)}</span></div>
                  <div><PlanText item={item} /></div>
                  <div><RecordText item={item} /></div>
                  <DayChips item={item} />
                  <div className="app-row att-actions">
                    {item.state === "absent" && <Button size="sm" variant="ghost" color="secondary" aria-label={`${target} 휴가 등록`} onClick={() => onLeave(item.person, item.date)}>휴가 등록</Button>}
                    {item.state !== "leave" && item.state !== "planned" && (
                      <Button size="sm" variant="outline" color="secondary" aria-label={`${target} 기록 ${item.record ? "수정" : "추가"}`} onClick={() => onEdit(item.person, item.date)}>
                        기록 {item.record ? "수정" : "추가"}
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
