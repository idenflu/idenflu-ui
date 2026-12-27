import * as React from "react";
import { Chip, Heading, Select, Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow } from "@idenflu/idf-ui-react";
import { useMedia } from "../shared/hooks";
import { isHalf, leaveTypes } from "./data";
import { DateNav } from "./DateNav";
import { dayLabel, durationLabel, rangeLabel, spanLabel, weekOf, weekday } from "./dates";
import { leaveOf, plannedMinutes, policy, presetOf, shiftName, shiftOf, todayOf, type Snapshot } from "./rules";

const steps: Record<string, [person: number, day: number]> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0], Home: [0, -7], End: [0, 7] };
const clamp = (value: number, last: number) => Math.max(0, Math.min(last, value));

function ShiftButton({ data, person, date, ...props }: { data: Snapshot; person: string; date: string } & React.ComponentPropsWithoutRef<"button">) {
  const shift = shiftOf(data, person, date), leave = leaveOf(data, person, date), away = shift && leave && !isHalf(leave.type);
  const name = data.people.find((item) => item.id === person)!.name;
  return (
    <button type="button" className="att-shift" data-shift={away ? "leave" : shift ? presetOf(shift) : "off"} {...props}>
      <span className="app-hidden">{name} {dayLabel(date)} </span>
      {away ? leaveTypes[leave.type] : shift ? shiftName(shift) : "휴무"}
      {shift && !away && <span className="app-number">{spanLabel(shift.start, shift.end)}</span>}
      {shift && leave && !away && <span>반차</span>}
    </button>
  );
}

function Total({ data, person, week }: { data: Snapshot; person: string; week: string[] }) {
  const minutes = plannedMinutes(data, person, week);
  return (
    <span className="app-number">
      {durationLabel(minutes)}
      {minutes > policy.weeklyLimit && <Chip size="sm" color="warning">{policy.weeklyLimit / 60}시간 초과</Chip>}
    </span>
  );
}

/** 휴가인 칸은 근무를 바꾸는 대신 그 휴가를 엽니다. */
export function Shifts({ data, date, onDateChange, heading, onOpen }: {
  data: Snapshot;
  date: string;
  onDateChange: (date: string) => void;
  heading: React.RefObject<HTMLHeadingElement | null>;
  onOpen: (person: string, date: string) => void;
}) {
  const wide = useMedia("(min-width: 861px)");
  const today = todayOf(data), week = weekOf(date), { people } = data;
  const hintId = React.useId();
  const table = React.useRef<HTMLTableElement>(null);
  const [row, setRow] = React.useState(0);
  // Tab 순서에는 한 칸만 넣고 화살표 키로 직원과 날짜를 옮깁니다.
  const move = (event: React.KeyboardEvent) => {
    const step = event.ctrlKey || event.metaKey || event.altKey ? undefined : steps[event.key];
    if (!step) return;
    event.preventDefault();
    const person = clamp(row + step[0], people.length - 1), column = clamp(week.indexOf(date) + step[1], 6);
    table.current?.querySelector<HTMLElement>(`[data-cell="${person}-${column}"]`)?.focus();
  };
  return (
    <>
      <div className="att-toolbar">
        <DateNav unit="주" date={date} today={today} onDateChange={onDateChange} />
        {!wide && <Select label="날짜" options={week.map((day) => ({ value: day, label: `${dayLabel(day)}${day === today ? " · 오늘" : ""}` }))} value={date} onValueChange={onDateChange} />}
      </div>
      <section className="app-stack" aria-labelledby="att-heading">
        <Heading as="h2" size="sm" id="att-heading" ref={heading} tabIndex={-1}>{wide ? `${week[0].slice(0, 4)}년 ${rangeLabel(week[0], week[6])}` : dayLabel(date)} 근무</Heading>
        {wide ? (
          <>
            <TableContainer label="주간 근무표">
              <Table ref={table} size="sm" className="att-board" aria-label="주간 근무표" aria-describedby={hintId}>
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell scope="col">직원</TableHeaderCell>
                    {week.map((day) => (
                      <TableHeaderCell key={day} scope="col" aria-current={day === today ? "date" : undefined}>
                        <span aria-hidden="true">{Number(day.slice(8))} {weekday(day)}</span><span className="app-hidden">{dayLabel(day)}</span>
                      </TableHeaderCell>
                    ))}
                    <TableHeaderCell scope="col">주간 합계</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {people.map(({ id, name, team }, index) => (
                    <TableRow key={id}>
                      <TableHeaderCell scope="row">{name}<span className="app-sub">{team}</span></TableHeaderCell>
                      {week.map((day, column) => (
                        <TableCell key={day}>
                          <ShiftButton data={data} person={id} date={day} data-cell={`${index}-${column}`} tabIndex={index === row && day === date ? 0 : -1}
                            onFocus={() => { setRow(index); if (day !== date) onDateChange(day); }} onKeyDown={move} onClick={() => onOpen(id, day)} />
                        </TableCell>
                      ))}
                      <TableCell><Total data={data} person={id} week={week} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <p className="app-sub" id={hintId}>화살표 키로 직원과 날짜를 옮기고 Enter로 근무를 바꿉니다. 야간은 시작한 날의 근무입니다.</p>
          </>
        ) : (
          <ul className="att-list att-day-list" aria-label={`${dayLabel(date)} 근무`}>
            {people.map(({ id, name, team }) => (
              <li key={id}>
                <div><strong>{name}</strong><span className="app-sub">{team} · 이번 주 <Total data={data} person={id} week={week} /></span></div>
                <ShiftButton data={data} person={id} date={date} onClick={() => onOpen(id, date)} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
