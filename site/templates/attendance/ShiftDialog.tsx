import { DatePicker, NumberField, Select, TimePicker, useToast } from "@idenflu/idf-ui-react";
import type { AttendanceApi } from "./api";
import { presets, type Preset } from "./data";
import { addDays, clockOf, durationLabel, shortDate, spanLabel } from "./dates";
import { FormDialog } from "./FormDialog";
import { checkShift, longestAssignment, personOf, presetOf, shiftOf, timesOf, type ShiftInput, type Snapshot } from "./rules";

export type ShiftTarget = { person: string; date: string };
const options = [
  ...(Object.keys(presets) as Preset[]).map((value) => ({ value, label: `${presets[value].label} ${spanLabel(presets[value].start, presets[value].end)}` })),
  { value: "custom", label: "시각 직접 입력" }, { value: "off", label: "휴무" },
];

export function ShiftDialog({ api, data, target, onClose, onSaved }: {
  api: AttendanceApi;
  data: Snapshot;
  target: ShiftTarget | null;
  onClose: () => void;
  onSaved: (data: Snapshot) => void;
}) {
  const toast = useToast();
  return (
    <FormDialog<ShiftTarget, ShiftInput> target={target} onClose={onClose}
      title={({ person, date }) => `${personOf(data, person).name} ${shortDate(date)} 근무`}
      source={({ person, date }) => {
        const shift = shiftOf(data, person, date);
        return {
          initial: {
            preset: shift ? presetOf(shift) : "off", start: clockOf(shift?.start ?? 540), end: clockOf(shift?.end ?? 1080), rest: String(shift?.rest ?? 60), until: date,
          },
          submitLabel: "저장",
          check: (input) => checkShift(data, person, date, input),
          save: async (input) => {
            const next = await api.assign(person, date, input);
            const period = input.until === date ? shortDate(date) : `${shortDate(date)}부터 ${shortDate(input.until!)}까지`;
            toast.show({ severity: "success", message: `${personOf(data, person).name} ${period} ${input.preset === "off" ? "휴무로 바꿨" : "근무를 배정했"}습니다.` });
            onClose();
            onSaved(next);
          },
          fields: ({ input, change, issues, pending }) => {
            const times = timesOf(input), related = ["preset", "start", "end", "rest"];
            return (
              <>
                <Select label="근무조" options={options} value={input.preset} error={issues.preset} readOnly={pending}
                  onValueChange={(next) => {
                    const preset = next as ShiftInput["preset"];
                    // 직접 입력으로 바꾸면 보던 근무조의 시각에서 이어서 고칩니다.
                    change({ preset, ...(preset === "custom" && times && { start: clockOf(times.start), end: clockOf(times.end), rest: String(times.rest) }) }, related);
                  }} />
                {input.preset === "custom" && (
                  <>
                    <div className="att-times">
                      <TimePicker label="시작" required minuteStep={5} value={input.start} error={issues.start} readOnly={pending} onValueChange={(start) => change({ start }, related)} />
                      <TimePicker label="종료" required minuteStep={5} value={input.end} error={issues.end} readOnly={pending} onValueChange={(end) => change({ end }, related)} />
                      <NumberField label="휴게" decimals={0} min="0" max="480" unit="분" value={input.rest} error={issues.rest} readOnly={pending} onValueChange={(rest) => change({ rest }, related)} />
                    </div>
                    <p className="app-sub att-hint" role="status">
                      {times ? `${spanLabel(times.start, times.end)}${times.end - times.start > times.rest ? ` · 휴게를 빼고 ${durationLabel(times.end - times.start - times.rest)}` : ""}`
                        : "종료가 시작보다 이르면 다음 날로 계산합니다."}
                    </p>
                  </>
                )}
                <DatePicker label="마지막 날" required min={date} max={addDays(date, longestAssignment - 1)} value={input.until} error={issues.until} readOnly={pending}
                  helperText={`${shortDate(date)}부터 이날까지 매일 같은 근무를 배정합니다.`} onValueChange={(until) => change({ until }, ["until", "preset"])} />
              </>
            );
          },
        };
      }} />
  );
}
