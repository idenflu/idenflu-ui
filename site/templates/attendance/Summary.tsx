import * as React from "react";
import {
  Button, DataGrid, DateRangePicker, DescriptionList, DescriptionListItem, Drawer, DrawerContent, DrawerTitle, EmptyState, Heading, IconButton,
  type DataGridColumn, type DateRangeValue,
} from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { useLast } from "../shared/hooks";
import { dayLabel, daysBetween, durationLabel, monthOf, rangeLabel } from "./dates";
import { DayChips, PlanText, RecordText } from "./Records";
import { summaryOf, todayOf, type Snapshot, type Summary as PersonSummary } from "./rules";

export type Period = [from: string, to: string];
const hours = (minutes: number) => (minutes ? durationLabel(minutes) : "–");
const days = (value: number) => (value ? `${value}일` : "–");
/** 파일에서는 다시 계산할 수 있도록 시간을 소수로 적습니다. */
const decimal = (minutes: number) => Math.round(minutes / 6) / 10;

function PersonDrawer({ item, period, onClose, onOpenDay }: { item: PersonSummary | null; period: Period; onClose: () => void; onOpenDay: (date: string) => void }) {
  const shown = useLast(item);
  // 아직 오지 않은 근무는 근무표에서 봅니다.
  const listed = shown?.days.filter((day) => day.state !== "planned") ?? [];
  return (
    <Drawer open={item !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <header>
        <DrawerTitle>{shown?.person.name} 기간 상세</DrawerTitle>
        <IconButton label="기간 상세 닫기" variant="ghost" color="secondary" onClick={onClose}><XIcon /></IconButton>
      </header>
      <DrawerContent>
        {shown && (
          <div className="app-stack">
            <DescriptionList labelPosition="left">
              <DescriptionListItem label="기간">{rangeLabel(...period)}</DescriptionListItem>
              <DescriptionListItem label="실근무">{shown.attended}일 · {durationLabel(shown.worked)}</DescriptionListItem>
              <DescriptionListItem label="휴가">연차 {shown.annual}일 · 병가 {shown.sick}일</DescriptionListItem>
            </DescriptionList>
            {listed.length === 0 ? <EmptyState size="sm" titleAs="p" title="이 기간에 기록이나 휴가가 없습니다" /> : (
              <ul className="att-days" aria-label={`${shown.person.name} 날짜별 기록`}>
                {[...listed].reverse().map((day) => (
                  <li key={day.date}>
                    <div className="app-section-head">
                      <button type="button" className="app-text-button" onClick={() => onOpenDay(day.date)}>{dayLabel(day.date)}</button>
                      <DayChips item={day} />
                    </div>
                    <div className="att-pair"><PlanText item={day} /><RecordText item={day} /></div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}

export function Summary({ data, period, onPeriodChange, heading, onOpenDay }: {
  data: Snapshot;
  period: Period;
  onPeriodChange: (period: Period) => void;
  heading: React.RefObject<HTMLHeadingElement | null>;
  onOpenDay: (date: string) => void;
}) {
  const [from, to] = period, today = todayOf(data);
  const [opened, setOpened] = React.useState<string | null>(null);
  const [range, setRange] = React.useState<DateRangeValue>(period);
  const [issue, setIssue] = React.useState("");
  const rows = React.useMemo(() => data.people.map((person) => summaryOf(data, person.id, from, to)), [data, from, to]);
  const choose = (next: DateRangeValue) => {
    setRange(next);
    const [first, last] = next;
    // 한쪽만 고른 동안에는 앞서 집계한 기간을 그대로 보여 줍니다.
    if (!first || !last) return setIssue("");
    if (daysBetween(first, last) > 365) return setIssue("한 번에 1년까지 집계할 수 있습니다.");
    setIssue("");
    onPeriodChange([first, last]);
  };
  const year = to.slice(0, 4);
  const columns: DataGridColumn<PersonSummary>[] = [
    {
      id: "name", header: "직원", accessor: (row) => row.person.name, card: "title", minWidth: 110, flex: 2,
      cell: (row) => <span><button type="button" className="app-text-button" onClick={() => setOpened(row.person.id)}>{row.person.name}</button><span className="app-sub">{row.person.team}</span></span>,
    },
    { id: "attended", header: "근무일", accessor: (row) => row.attended, align: "end", minWidth: 80, flex: 1, cell: (row) => days(row.attended) },
    { id: "worked", header: "실근무", accessor: (row) => row.worked, exportAccessor: (row) => decimal(row.worked), align: "end", minWidth: 120, flex: 2, cell: (row) => hours(row.worked) },
    { id: "extra", header: "초과", accessor: (row) => row.extra, exportAccessor: (row) => decimal(row.extra), align: "end", minWidth: 100, flex: 1, cell: (row) => hours(row.extra) },
    { id: "night", header: "야간", accessor: (row) => row.night, exportAccessor: (row) => decimal(row.night), align: "end", minWidth: 110, flex: 1, cell: (row) => hours(row.night) },
    { id: "late", header: "지각·조퇴", accessor: (row) => row.late + row.early, align: "end", minWidth: 100, flex: 1, cell: (row) => (row.late + row.early ? `${row.late + row.early}회` : "–") },
    { id: "open", header: "확인할 기록", accessor: (row) => row.open, align: "end", minWidth: 110, flex: 1, cell: (row) => (row.open ? `${row.open}건` : "–") },
    { id: "annual", header: "연차", accessor: (row) => row.annual, align: "end", minWidth: 80, flex: 1, cell: (row) => days(row.annual) },
    { id: "sick", header: "병가", accessor: (row) => row.sick, align: "end", minWidth: 80, flex: 1, cell: (row) => days(row.sick) },
    { id: "remaining", header: `${year}년 남은 연차`, accessor: (row) => row.remaining, align: "end", minWidth: 130, flex: 1, cell: (row) => `${row.remaining}일` },
  ];
  return (
    <>
      <div className="att-toolbar">
        <DateRangePicker className="att-range" label="집계 기간" startLabel="집계 시작일" endLabel="집계 종료일" value={range} error={issue} onValueChange={choose} />
        <div className="app-row">
          <Button variant="outline" color="secondary" onClick={() => choose(monthOf(today, -1))}>지난달</Button>
          <Button variant="outline" color="secondary" onClick={() => choose(monthOf(today))}>이번 달</Button>
        </div>
      </div>
      <section className="app-stack" aria-labelledby="att-heading">
        <Heading as="h2" size="sm" id="att-heading" ref={heading} tabIndex={-1}>{rangeLabel(from, to)} 집계</Heading>
        <DataGrid label="직원별 근태 집계" rows={rows} columns={columns} getRowId={(row) => row.person.id} getRowLabel={(row) => row.person.name}
          searchable={false} pagination={false} showDensityToggle={false} cardBreakpoint={860} exportable exportFormats={["csv", "xlsx"]} exportFileName={`근태-${from}-${to}`}
          emptyMessage="집계할 직원이 없습니다." />
        <ul className="app-sub att-notes">
          <li>자정을 넘긴 근무는 모두 시작한 날에 넣습니다. 퇴근 기록이 없는 날은 실근무에서 빠집니다.</li>
          <li>초과는 그날 배정한 시간보다 더 일한 시간이고, 야간은 22:00–06:00에 걸친 시간으로 휴게를 빼지 않습니다.</li>
          <li>휴가는 근무가 배정된 날만 세며, 남은 연차에는 예정된 휴가도 반영합니다.</li>
        </ul>
      </section>
      <PersonDrawer item={rows.find((row) => row.person.id === opened) ?? null} period={period} onClose={() => setOpened(null)}
        onOpenDay={(date) => {
          setOpened(null);
          onOpenDay(date);
        }} />
    </>
  );
}
