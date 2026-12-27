import * as React from "react";
import { Button, Skeleton, useToast } from "@idenflu/idf-ui-react";
import { PlusIcon } from "@idenflu/idf-ui-react/icons";
import { AppFrame, LoadError, PageHead } from "../shared/AppFrame";
import { ConfirmAction } from "../shared/ConfirmAction";
import { dateOf } from "../shared/format";
import { useExample, useFocusFallback, useLast, useLoad, useView } from "../shared/hooks";
import { createAttendanceApi, type AttendanceApi } from "./api";
import { leaveTypes, type Leave } from "./data";
import { monthOf, rangeLabel } from "./dates";
import { LeaveDialog, type LeaveTarget } from "./LeaveDialog";
import { Leaves } from "./Leaves";
import { RecordDialog, recordName, type RecordTarget } from "./RecordDialog";
import { Records, type RecordFilter } from "./Records";
import { leaveOf, personOf, shiftOf, type Snapshot } from "./rules";
import { ShiftDialog, type ShiftTarget } from "./ShiftDialog";
import { Shifts } from "./Shifts";
import { Summary, type Period } from "./Summary";

const views = [
  { value: "records", label: "출퇴근 기록" }, { value: "shifts", label: "근무표" }, { value: "leave", label: "휴가" }, { value: "summary", label: "기간 집계" },
] as const;
type View = (typeof views)[number]["value"];
const descriptions: Record<View, string> = {
  records: "빠졌거나 잘못된 출퇴근 기록을 확인하고 고칩니다.",
  shifts: "칸을 눌러 근무를 배정합니다. 근무 사이의 휴식 시간을 함께 확인합니다.",
  leave: "휴가를 등록하거나 취소하면 근무 시간과 남은 연차에 바로 반영됩니다.",
  summary: "기간을 정해 직원별 근무 시간과 휴가 일수를 확인합니다.",
};
type Target = { kind: "record"; value: RecordTarget } | { kind: "shift"; value: ShiftTarget } | { kind: "leave"; value: LeaveTarget };
type Removal = { kind: "record"; person: string; date: string } | { kind: "leave"; leave: Leave };

function Workspace({ api, view, onViewChange, date, onDateChange }: {
  api: AttendanceApi;
  view: View;
  onViewChange: (view: View) => void;
  date: string;
  onDateChange: (date: string) => void;
}) {
  const toast = useToast();
  const loaded = useLoad(api.load);
  const { data } = loaded;
  const [filter, setFilter] = React.useState<RecordFilter>("day");
  const [person, setPerson] = React.useState("");
  const [period, setPeriod] = React.useState<Period>(() => monthOf(dateOf(new Date())));
  const [target, setTarget] = React.useState<Target | null>(null);
  const [removing, setRemoving] = React.useState<Removal | null>(null);
  const removed = useLast(removing);
  // 저장하면 누른 버튼이 목록에서 사라지기도 합니다. 그때는 목록 제목에서 이어서 탐색합니다.
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading, target !== null || removing !== null);
  const close = () => {
    setTarget(null);
    keepFocus();
  };
  const settle = (next: Snapshot) => {
    loaded.replace(next);
    keepFocus();
  };
  const openLeave = (value: LeaveTarget) => setTarget({ kind: "leave", value });
  const openRecord = (value: RecordTarget) => setTarget({ kind: "record", value });
  const dialog = data && { api, data, onClose: close, onSaved: settle };
  return (
    <>
      <PageHead title={views.find((item) => item.value === view)!.label} description={descriptions[view]}>
        {data && view === "records" && filter === "day" && <Button onClick={() => openRecord({ person: null, date })}><PlusIcon />출퇴근 추가</Button>}
        {data && view === "leave" && <Button onClick={() => openLeave({ person })}><PlusIcon />휴가 등록</Button>}
      </PageHead>
      {loaded.loading && <Skeleton shape="rounded" height={420} />}
      {loaded.failed && <LoadError target="근태 기록을" onRetry={loaded.reload} />}
      {data && view === "records" && (
        <Records data={data} date={date} onDateChange={onDateChange} filter={filter} onFilterChange={setFilter} heading={heading}
          onEdit={(id, on) => openRecord({ person: id, date: on })} onLeave={(id, on) => openLeave({ person: id, date: on })} onAssign={() => onViewChange("shifts")} />
      )}
      {data && view === "shifts" && (
        <Shifts data={data} date={date} onDateChange={onDateChange} heading={heading}
          onOpen={(id, on) => {
            const leave = leaveOf(data, id, on);
            if (leave && shiftOf(data, id, on)) openLeave({ leave });
            else setTarget({ kind: "shift", value: { person: id, date: on } });
          }} />
      )}
      {data && view === "leave" && <Leaves data={data} person={person} onPersonChange={setPerson} heading={heading} onEdit={(leave) => openLeave({ leave })} onRemove={(leave) => setRemoving({ kind: "leave", leave })} />}
      {data && view === "summary" && (
        <Summary data={data} period={period} onPeriodChange={setPeriod} heading={heading}
          onOpenDay={(on) => {
            setFilter("day");
            onDateChange(on);
            onViewChange("records");
          }} />
      )}
      {dialog && (
        <>
          <RecordDialog {...dialog} target={target?.kind === "record" ? target.value : null} onRemove={(value) => setRemoving({ kind: "record", ...value })} />
          <ShiftDialog {...dialog} target={target?.kind === "shift" ? target.value : null} />
          <LeaveDialog {...dialog} target={target?.kind === "leave" ? target.value : null} />
        </>
      )}
      <ConfirmAction open={removing !== null} onClose={() => setRemoving(null)} destructive cancelLabel="닫기"
        title={removed?.kind === "leave" ? "휴가를 취소할까요?" : "출퇴근 기록을 삭제할까요?"} confirmLabel={removed?.kind === "leave" ? "휴가 취소" : "삭제"}
        onConfirm={async () => {
          if (!removed || !data) return;
          const next = removed.kind === "leave" ? await api.removeLeave(removed.leave.id) : await api.removeRecord(removed.person, removed.date);
          setTarget(null);
          settle(next);
          toast.show({
            severity: "success",
            message: removed.kind === "leave" ? `${personOf(data, removed.leave.person).name} 휴가를 취소했습니다.` : `${recordName(data, removed)} 기록을 삭제했습니다.`,
          });
        }}>
        {removed && data && (removed.kind === "leave"
          ? `${personOf(data, removed.leave.person).name} ${rangeLabel(removed.leave.from, removed.leave.to)} ${leaveTypes[removed.leave.type]}입니다. 배정했던 근무가 다시 나타납니다.`
          : `${recordName(data, removed)} 기록과 수정 이력이 사라지며 되돌릴 수 없습니다.`)}
      </ConfirmAction>
    </>
  );
}

export function App() {
  const [view, setView] = useView<View>(views);
  const { api, key, situations } = useExample(createAttendanceApi);
  // 출퇴근과 근무표를 오가도 보던 날짜를 유지합니다.
  const [date, setDate] = React.useState(() => dateOf(new Date()));
  return (
    <AppFrame service="근태 관리" views={views} view={view} onViewChange={setView} situations={situations}>
      <Workspace key={key} api={api} view={view} onViewChange={setView} date={date} onDateChange={setDate} />
    </AppFrame>
  );
}
