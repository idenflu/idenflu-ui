import { useState } from "react";
import {
  Box,
  Button,
  DatePicker,
  DateRangePicker,
  Segmented,
  type DateRangeValue,
  type DateValue,
} from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import {
  matchingPreset,
  presetRange,
  presets,
  withinLimits,
  type RangePreset,
} from "./range-presets";

const min = "2024-01-01",
  max = "2026-12-31";

/** Period buttons next to a controlled DateRangePicker. The pressed button follows the value. */
function DateRangePresets({ today = new Date() }: { today?: Date }) {
  const [range, setRange] = useState<DateRangeValue>([null, null]);
  const options = presets.map(({ value, label }) => ({
    value,
    label,
    range: presetRange(value, today),
  }));
  const unavailable = options.filter(({ range }) => !withinLimits(range, min, max));
  return (
    <Box display="grid" gap={16} minWidth={0}>
      <Segmented
        label="조회 기간 빠른 선택"
        value={matchingPreset(range, today) ?? ""}
        options={options.map(({ value, label, range }) => ({
          value,
          label,
          disabled: !withinLimits(range, min, max),
        }))}
        onValueChange={(value) => setRange(presetRange(value as RangePreset, today))}
      />
      <ul className="component-helper" aria-label="빠른 선택 기간">
        {options.map(({ value, label, range }) => (
          <li key={value}>
            {label}: {range[0]} ~ {range[1]}
          </li>
        ))}
      </ul>
      {/* Tell users before they choose that a period cannot be used, instead of shortening it. */}
      {unavailable.length > 0 && (
        <p className="component-helper" role="status">
          {unavailable.map(({ label }) => label).join(", ")}은 조회 가능 기간({min} ~ {max}) 밖의 날짜를 포함해 선택할 수 없습니다.
        </p>
      )}
      <DateRangePicker
        label="조회 기간"
        startLabel="조회 시작일"
        endLabel="조회 종료일"
        min={min}
        max={max}
        value={range}
        onValueChange={setRange}
      />
      <Box display="flex" gap={8} flexWrap="wrap" alignItems="center">
        <Button variant="outline" onClick={() => setRange([null, null])}>
          기간 초기화
        </Button>
        <p className="component-helper" role="status" aria-label="빠른 선택 확정값">
          확정값: {range[0] ?? "null"} ~ {range[1] ?? "null"}
        </p>
      </Box>
    </Box>
  );
}

const code = `import { useState } from 'react';
import {
  Box, Button, DateRangePicker, Segmented, type DateRangeValue,
} from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

// 이 예제의 기간 기준입니다. 조회 화면마다 기준이 다르면 이 함수를 바꿉니다.
export type RangePreset = 'last7' | 'thisMonth' | 'lastMonth';
export type DateRange = readonly [string | null, string | null];

export const presets: { value: RangePreset; label: string }[] = [
  { value: 'last7', label: '최근 7일' },
  { value: 'thisMonth', label: '이번 달' },
  { value: 'lastMonth', label: '지난달' },
];

const pad = (value: number) => String(value).padStart(2, '0');
// Read the local date instead of toISOString so a time zone never moves the day.
const toKey = (date: Date) =>
  [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');

/** Inclusive range of a preset. Last 7 days include today; months run from the first to the last day. */
export function presetRange(preset: RangePreset, today: Date): [string, string] {
  const year = today.getFullYear(), month = today.getMonth(), day = today.getDate();
  if (preset === 'last7')
    return [toKey(new Date(year, month, day - 6, 12)), toKey(new Date(year, month, day, 12))];
  const offset = preset === 'lastMonth' ? -1 : 0;
  return [toKey(new Date(year, month + offset, 1, 12)), toKey(new Date(year, month + offset + 1, 0, 12))];
}

/** Whether both ends lie within the limits, so a preset is never shortened to fit. */
export const withinLimits = (range: DateRange, min: string, max: string) =>
  !!range[0] && !!range[1] && range[0] >= min && range[1] <= max;

/** The preset equal to the current value. Editing or clearing a date clears the pressed button. */
export const matchingPreset = (value: DateRange, today: Date) =>
  presets.find(({ value: preset }) => {
    const range = presetRange(preset, today);
    return range[0] === value[0] && range[1] === value[1];
  })?.value;

const min = '2024-01-01', max = '2026-12-31';

export function DateRangePresetsExample({ today = new Date() }: { today?: Date }) {
  const [range, setRange] = useState<DateRangeValue>([null, null]);
  const options = presets.map(({ value, label }) => ({ value, label, range: presetRange(value, today) }));
  const unavailable = options.filter(({ range }) => !withinLimits(range, min, max));
  return (
    <Box display="grid" gap={16}>
      {/* 눌린 버튼은 저장하지 않고 현재 값에서 계산하므로 직접 수정·지우기 뒤에도 맞습니다. */}
      <Segmented label="조회 기간 빠른 선택" value={matchingPreset(range, today) ?? ''}
        options={options.map(({ value, label, range }) => ({ value, label, disabled: !withinLimits(range, min, max) }))}
        onValueChange={(value) => setRange(presetRange(value as RangePreset, today))} />
      <ul aria-label="빠른 선택 기간">
        {options.map(({ value, label, range }) => <li key={value}>{label}: {range[0]} ~ {range[1]}</li>)}
      </ul>
      {/* 허용 범위에 맞춰 기간을 줄이지 않고, 고르기 전에 사용할 수 없음을 알립니다. */}
      {unavailable.length > 0 && (
        <p role="status">
          {unavailable.map(({ label }) => label).join(', ')}은 조회 가능 기간({min} ~ {max}) 밖의 날짜를 포함해 선택할 수 없습니다.
        </p>
      )}
      <DateRangePicker label="조회 기간" startLabel="조회 시작일" endLabel="조회 종료일"
        min={min} max={max} value={range} onValueChange={setRange} />
      <Box display="flex" gap={8} flexWrap="wrap" alignItems="center">
        <Button variant="outline" onClick={() => setRange([null, null])}>기간 초기화</Button>
        <p role="status">확정값: {range[0] ?? 'null'} ~ {range[1] ?? 'null'}</p>
      </Box>
    </Box>
  );
}`;

// The example date changes only the documentation demo; an app passes nothing and uses today.
const atNoon = (value: DateValue) => {
  const [year, month, day] = (value ?? "").split("-").map(Number);
  return value ? new Date(year, month - 1, day, 12) : undefined;
};

export function DateRangePresetsDemo() {
  const [base, setBase] = useState<DateValue>("2026-03-01");
  return (
    <Section
      id="date-range-presets"
      numbered={false}
      title="자주 쓰는 조회 기간"
      description="기간 버튼으로 제어형 DateRangePicker의 시작일과 종료일을 함께 바꿉니다. 최근 7일은 오늘을 포함한 7일, 이번 달과 지난달은 각 달의 첫날부터 마지막 날까지이며 로컬 날짜로 계산합니다. 실제 조회 화면은 다른 기준을 쓸 수 있으므로 기준 함수를 앱에 맞게 바꿉니다. 날짜를 직접 고치거나 지우면 눌린 버튼도 값에 맞춰 바뀝니다."
    >
      <ExampleFrame language="tsx" label="자주 쓰는 조회 기간 코드" code={code}>
        <Box display="grid" gap={24} minWidth={0} maxWidth={560}>
          <DatePicker
            label="예제 기준일"
            min={min}
            max={max}
            value={base}
            onValueChange={setBase}
            helperText="예제에서만 오늘을 대신합니다. 2024-03-01은 윤년의 2월, 2025-01-05는 연도 경계, 2024-01-10은 조회 가능 기간 밖의 지난달을 확인할 수 있습니다."
          />
          {/* A new base date starts the example over, as a new day would in an app. */}
          <DateRangePresets key={base ?? "today"} today={atNoon(base)} />
        </Box>
      </ExampleFrame>
    </Section>
  );
}
