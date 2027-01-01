import { useState } from "react";
import {
  DatePicker,
  DateRangePicker,
  Grid,
  type DateRangeValue,
  type DateValue,
} from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const code = `import { useState } from 'react';
import { DatePicker, DateRangePicker, type DateRangeValue, type DateValue } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function DateJumpExample() {
  const [date, setDate] = useState<DateValue>('2026-11-12');
  const [range, setRange] = useState<DateRangeValue>(['2026-11-02', null]);
  // 연도·월 버튼은 기본으로 제공됩니다. 목록을 탐색하는 동안에는 값이 바뀌지 않습니다.
  return <>
    <DatePicker label="이력 조회일" min="2020-01-01" max="2026-12-31"
      value={date} onValueChange={setDate} />
    <DateRangePicker label="장기 일정" startLabel="일정 시작일" endLabel="일정 종료일"
      value={range} onValueChange={setRange} />
    <p role="status">확정값: {date ?? 'null'} / {range[0] ?? 'null'} ~ {range[1] ?? 'null'}</p>
  </>;
}`;

export function DateJumpDemo() {
  const [date, setDate] = useState<DateValue>("2026-11-12");
  const [range, setRange] = useState<DateRangeValue>(["2026-11-02", null]);
  return (
    <Section
      id="date-jump"
      numbered={false}
      title="연도와 월로 바로 이동"
      description="달력 제목의 연도·월 버튼을 누르면 날짜 칸이 3열 4행의 연도나 월 목록으로 바뀝니다. 연도를 고르면 그 해의 월 목록이, 월을 고르면 그 달의 날짜가 열리고 같은 해의 다른 달은 월 버튼에서 바로 고릅니다. 목록을 탐색하는 동안에는 입력값과 onValueChange가 바뀌지 않으며 날짜를 골라야 확정됩니다."
    >
      <ExampleFrame language="tsx" label="연도와 월로 바로 이동 코드" code={code}>
        <Grid
          container
          columns={{ xs: 1, sm: 2 }}
          rowGap={24}
          columnGap={32}
          alignItems="start"
          className="site-field-grid"
        >
          <DatePicker
            label="이력 조회일"
            min="2020-01-01"
            max="2026-12-31"
            value={date}
            onValueChange={setDate}
            helperText="2020–2026년 안에서 선택합니다. 고를 수 있는 날짜가 없는 연도·월과 그쪽 이동 버튼은 비활성화합니다."
          />
          <DateRangePicker
            label="장기 일정"
            startLabel="일정 시작일"
            endLabel="일정 종료일"
            value={range}
            onValueChange={setRange}
            helperText="시작일을 고른 상태에서 연도·월을 옮겨도 종료일 선택 단계가 유지됩니다."
          />
        </Grid>
        <p className="component-helper" role="status" aria-label="바로 이동 확정값">
          확정값: {date ?? "null"} / {range[0] ?? "null"} ~ {range[1] ?? "null"}
        </p>
      </ExampleFrame>
    </Section>
  );
}
