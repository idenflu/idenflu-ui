import { Button, NumberField, Select, TextField, TimePicker, useToast } from "@idenflu/idf-ui-react";
import type { AttendanceApi } from "./api";
import { dayLabel, durationLabel, shortDate, spanLabel, timeLabel } from "./dates";
import { isHalf, leaveTypes, type Entry } from "./data";
import { FormDialog } from "./FormDialog";
import { attendanceOf, checkRecord, dayOf, entryOf, leaveOf, personOf, planOf, recordInput, type RecordInput, type Snapshot } from "./rules";

/** person이 없으면 기록이 없는 직원 중에서 고릅니다. */
export type RecordTarget = { person: string | null; date: string };

const entryLabel = ({ start, end }: Entry) => (end === null ? `${timeLabel(start)} 출근` : spanLabel(start, end));

export function RecordDialog({ api, data, target, onClose, onSaved, onRemove }: {
  api: AttendanceApi;
  data: Snapshot;
  target: RecordTarget | null;
  onClose: () => void;
  onSaved: (data: Snapshot) => void;
  onRemove: (target: { person: string; date: string }) => void;
}) {
  const toast = useToast();
  return (
    <FormDialog<RecordTarget, RecordInput> target={target} onClose={onClose}
      title={({ person, date }) => person ? `${personOf(data, person).name} ${shortDate(date)} 출퇴근 ${attendanceOf(data, person, date) ? "수정" : "추가"}` : `${shortDate(date)} 출퇴근 추가`}
      source={({ person, date }) => {
        const record = person ? attendanceOf(data, person, date) : undefined;
        const restOf = (id: string) => planOf(data, id, date)?.rest ?? 0;
        return {
          initial: recordInput(record, person ?? "", person ? restOf(person) : 0),
          submitLabel: record ? "저장" : "추가",
          check: (input) => checkRecord(data, date, input),
          save: async (input) => {
            const next = await api.saveRecord(date, input);
            toast.show({ severity: "success", message: `${personOf(data, input.person).name} ${shortDate(date)} 기록을 ${record ? "고쳤" : "추가했"}습니다.` });
            onClose();
            onSaved(next);
          },
          extra: record && ((pending) => <Button variant="ghost" color="danger" disabled={pending} onClick={() => onRemove({ person: record.person, date })}>삭제</Button>),
          fields: ({ input, change, issues, pending }) => {
            const plan = input.person ? planOf(data, input.person, date) : null, entry = entryOf(data, date, input);
            const length = entry && entry.end !== null ? entry.end - entry.start - entry.rest : null;
            const times = ["start", "end", "rest"];
            return (
              <>
                {!person && (
                  <Select label="직원" required placeholder="선택하세요" value={input.person} error={issues.person} readOnly={pending}
                    options={data.people.filter((item) => {
                      const leave = leaveOf(data, item.id, date);
                      return !attendanceOf(data, item.id, date) && (!leave || isHalf(leave.type));
                    }).map((item) => ({ value: item.id, label: `${item.name} · ${item.team}` }))}
                    onValueChange={(next) => change({ person: next, rest: String(next ? restOf(next) : 0) }, ["person", ...times])} />
                )}
                {input.person && (
                  <p className="app-note att-flat">
                    {plan ? `배정한 근무 ${spanLabel(plan.start, plan.end)}` : "배정한 근무가 없는 날입니다."}
                    {plan && dayOf(data, input.person, date).leave && ` · ${leaveTypes[dayOf(data, input.person, date).leave!.type]}`}
                  </p>
                )}
                <div className="att-times">
                  <TimePicker label="출근" required value={input.start} error={issues.start} readOnly={pending} onValueChange={(start) => change({ start }, times)} />
                  <TimePicker label="퇴근" value={input.end} error={issues.end} readOnly={pending} onValueChange={(end) => change({ end }, times)} />
                  <NumberField label="휴게" decimals={0} min="0" max="480" unit="분" value={input.rest} error={issues.rest} readOnly={pending} onValueChange={(rest) => change({ rest }, times)} />
                </div>
                {/* 시각을 고치면 문구가 바뀝니다. 아래 버튼이 밀리지 않도록 두 줄의 자리를 미리 둡니다. */}
                <p className="app-sub att-hint" role="status">
                  {!entry ? "자정을 넘긴 퇴근은 다음 날로 계산합니다." : entry.end === null ? `${timeLabel(entry.start)} 출근 · 퇴근은 입력하지 않았습니다.`
                    : `${spanLabel(entry.start, entry.end)}${length !== null && length > 0 ? ` · 휴게를 빼고 ${durationLabel(length)}` : ""}`}
                </p>
                <TextField label="사유" required maxLength={100} autoComplete="off" placeholder="예: 단말기 오류로 누락" value={input.reason} error={issues.reason} readOnly={pending}
                  onChange={(typed) => change({ reason: typed.target.value })} />
                {record && record.edits.length > 0 && (
                  <section className="app-stack att-history" aria-labelledby="att-history">
                    <h3 id="att-history">수정 이력</h3>
                    <ul className="app-plain-list">
                      {[...record.edits].reverse().map((edit, index) => (
                        <li key={index}>{edit.reason}<span className="app-sub">{edit.at} · {edit.before ? `이전 기록 ${entryLabel(edit.before)}` : "새로 추가"}</span></li>
                      ))}
                    </ul>
                  </section>
                )}
              </>
            );
          },
        };
      }} />
  );
}

export const recordName = (data: Snapshot, { person, date }: { person: string; date: string }) => `${personOf(data, person).name} ${dayLabel(date)}`;
