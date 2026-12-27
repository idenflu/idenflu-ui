import { DatePicker, Select, TextField, useToast } from "@idenflu/idf-ui-react";
import type { AttendanceApi } from "./api";
import { isHalf, leaveTypes, type Leave, type LeaveType } from "./data";
import { shortDate } from "./dates";
import { FormDialog } from "./FormDialog";
import { checkLeave, leaveDates, personOf, remaining, todayOf, type LeaveInput, type Snapshot } from "./rules";

/** leave가 없으면 새 휴가입니다. 출근 기록이 없는 날에서 열면 직원과 날짜를 채웁니다. */
export type LeaveTarget = { leave?: Leave; person?: string; date?: string };
const typeOptions = Object.entries(leaveTypes).map(([value, label]) => ({ value, label }));

export function LeaveDialog({ api, data, target, onClose, onSaved }: {
  api: AttendanceApi;
  data: Snapshot;
  target: LeaveTarget | null;
  onClose: () => void;
  onSaved: (data: Snapshot) => void;
}) {
  const toast = useToast();
  return (
    <FormDialog<LeaveTarget, LeaveInput> target={target} onClose={onClose} title={({ leave }) => (leave ? "휴가 수정" : "휴가 등록")}
      source={({ leave, person = "", date = todayOf(data) }) => ({
        initial: leave ? { person: leave.person, type: leave.type, from: leave.from, to: leave.to, reason: leave.reason } : { person, type: "annual", from: date, to: date, reason: "" },
        submitLabel: leave ? "저장" : "등록",
        check: (input) => checkLeave(data, leave?.id ?? null, input),
        save: async (input) => {
          const next = await api.saveLeave(leave?.id ?? null, input);
          toast.show({ severity: "success", message: `${personOf(data, input.person).name} ${leaveTypes[input.type]}를 ${leave ? "고쳤" : "등록했"}습니다.` });
          onClose();
          onSaved(next);
        },
        fields: ({ input, change, issues, pending }) => {
          const half = isHalf(input.type), first = input.from, last = half ? first : input.to, period = ["from", "to"];
          const others = { ...data, leaves: data.leaves.filter((item) => item.id !== leave?.id) };
          const days = input.person && first && last && first <= last ? leaveDates(others, { person: input.person, from: first, to: last }).length * (half ? 0.5 : 1) : null;
          const year = (first ?? todayOf(data)).slice(0, 4);
          return (
            <>
              <Select label="직원" required placeholder="선택하세요" options={data.people.map((item) => ({ value: item.id, label: `${item.name} · ${item.team}` }))}
                value={input.person} error={issues.person} readOnly={pending} onValueChange={(next) => change({ person: next }, ["person", ...period])} />
              <Select label="종류" options={typeOptions} value={input.type} readOnly={pending} onValueChange={(next) => change({ type: next as LeaveType, ...(half && { to: first }) }, period)} />
              <div className="att-period">
                <DatePicker label={half ? "날짜" : "시작일"} required value={first} error={issues.from} readOnly={pending}
                  // 종료일이 앞서게 되면 하루 휴가로 맞춥니다.
                  onValueChange={(next) => change({ from: next, ...(next && (!input.to || input.to < next) && { to: next }) }, period)} />
                {!half && <DatePicker label="종료일" required value={input.to} error={issues.to} readOnly={pending} onValueChange={(to) => change({ to }, period)} />}
              </div>
              {/* 날짜를 고치면 문구가 바뀝니다. 아래 버튼이 밀리지 않도록 두 줄의 자리를 미리 둡니다. */}
              <p className="app-sub att-hint" role="status">
                {days === null || !first ? "직원과 날짜를 고르면 사용하는 일수를 계산합니다."
                  : `${shortDate(first)}부터 ${days}일 사용${input.type === "sick" ? "" : ` · ${year}년 남은 연차 ${remaining(others, input.person, year)}일`}. 근무가 없는 날은 세지 않습니다.`}
              </p>
              <TextField label="사유" maxLength={100} autoComplete="off" value={input.reason} readOnly={pending} onChange={(typed) => change({ reason: typed.target.value })} />
            </>
          );
        },
      })} />
  );
}
