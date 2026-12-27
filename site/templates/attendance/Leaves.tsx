import * as React from "react";
import { Button, Chip, EmptyState, Heading, Select } from "@idenflu/idf-ui-react";
import { isHalf, leaveTypes, type Leave } from "./data";
import { dayLabel, fullDate, rangeLabel } from "./dates";
import { leaveDates, personOf, remaining, todayOf, type Snapshot } from "./rules";

const daysOf = (data: Snapshot, leave: Leave) => leaveDates(data, leave).length * (isHalf(leave.type) ? 0.5 : 1);

export function Leaves({ data, person, onPersonChange, heading, onEdit, onRemove }: {
  data: Snapshot;
  person: string;
  onPersonChange: (person: string) => void;
  heading: React.RefObject<HTMLHeadingElement | null>;
  onEdit: (leave: Leave) => void;
  onRemove: (leave: Leave) => void;
}) {
  const today = todayOf(data), year = today.slice(0, 4);
  const shown = data.leaves.filter((leave) => !person || leave.person === person).sort((a, b) => b.from.localeCompare(a.from));
  return (
    <>
      <div className="att-toolbar">
        <Select label="직원" clearable placeholder="전체 직원" options={data.people.map((item) => ({ value: item.id, label: `${item.name} · ${item.team}` }))} value={person} onValueChange={onPersonChange} />
        {person && <p className="app-note att-flat">{year}년 남은 연차 {remaining(data, person, year)}일</p>}
      </div>
      <section className="app-stack" aria-labelledby="att-heading">
        <Heading as="h2" size="sm" id="att-heading" ref={heading} tabIndex={-1}>{person ? personOf(data, person).name : "전체"} 휴가 {shown.length}건</Heading>
        {shown.length === 0 ? (
          <EmptyState titleAs="p" title="등록한 휴가가 없습니다" description="휴가를 등록하면 근무표와 기간 집계에 함께 반영됩니다." />
        ) : (
          <ul className="att-list att-leave-list" aria-label="휴가">
            {shown.map((leave) => {
              const { name, team } = personOf(data, leave.person), target = `${name} ${rangeLabel(leave.from, leave.to)} 휴가`;
              const [label, color] = leave.to < today ? ["사용함", "neutral"] as const : leave.from > today ? ["예정", "info"] as const : ["휴가 중", "success"] as const;
              return (
                <li key={leave.id}>
                  <div><strong>{name}</strong><span className="app-sub">{team}</span></div>
                  <div className="app-number">
                    {fullDate(leave.from)}{leave.to !== leave.from && ` – ${(leave.from.slice(0, 4) === leave.to.slice(0, 4) ? dayLabel : fullDate)(leave.to)}`}
                    <span className="app-sub">{leaveTypes[leave.type]} {daysOf(data, leave)}일{leave.reason && ` · ${leave.reason}`}</span>
                  </div>
                  <span><Chip size="sm" color={color}>{label}</Chip></span>
                  <div className="app-row att-actions">
                    <Button size="sm" variant="outline" color="secondary" aria-label={`${target} 수정`} onClick={() => onEdit(leave)}>수정</Button>
                    <Button size="sm" variant="ghost" color="danger" aria-label={`${target} 취소`} onClick={() => onRemove(leave)}>휴가 취소</Button>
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
