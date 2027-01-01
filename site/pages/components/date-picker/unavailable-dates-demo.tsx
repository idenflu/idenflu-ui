import * as React from "react";
import {
  Box,
  Button,
  DatePicker,
  Grid,
  type DateValue,
} from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const code = `import { useState, type FormEvent } from 'react';
import { Button, DatePicker, type DateValue } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function MeetingDateExample() {
  const [date, setDate] = useState<DateValue>('2026-12-22');
  // 화면을 연 시점에 서버가 알려 준 마감일입니다.
  const [booked, setBooked] = useState(['2026-12-24', '2026-12-31']);
  const [serverError, setServerError] = useState('');
  const [result, setResult] = useState('');
  const isClosed = (value: string) => {
    const [year, month, day] = value.split('-').map(Number);
    const weekday = new Date(year, month - 1, day).getDay();
    return weekday === 0 || weekday === 6 || value === '2026-12-25' ||
      value.startsWith('2027-01-') || booked.includes(value);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // 실제 앱에서는 서버 응답으로 이 날짜가 방금 마감됐는지 확인합니다.
    if (date === '2026-12-30') {
      setServerError('방금 예약이 마감된 날짜입니다. 다른 날짜를 선택해주세요.');
      setBooked((previous) => [...previous, date]);
      setResult('');
      return;
    }
    setResult(date + ' 예약을 요청했습니다.');
  };

  return <form onSubmit={submit}>
    <DatePicker label="미팅 날짜" name="meetingDate" required
      min="2026-12-01" max="2027-02-26" isDateDisabled={isClosed}
      value={date} onValueChange={(value) => { setDate(value); setServerError(''); setResult(''); }}
      error={serverError || undefined}
      helperText="평일만 예약할 수 있습니다. 2027년 1월은 예약을 받지 않습니다. 12월 30일을 제출하면 방금 마감된 것으로 응답합니다." />
    <Button type="submit">예약 요청</Button>
    <p role="status">확정값 {date} · 마감일 {booked.join(', ')}</p>
    <p aria-live="polite">{result}</p>
  </form>;
}`;

// 모의 서버가 제출 시점에 방금 마감됐다고 응답하는 날짜입니다.
const closingOnSubmit = "2026-12-30";

export function DateUnavailableDemo() {
  const [date, setDate] = React.useState<DateValue>("2026-12-22");
  const [booked, setBooked] = React.useState<readonly string[]>([
    "2026-12-24",
    "2026-12-31",
  ]);
  const [serverError, setServerError] = React.useState("");
  const [result, setResult] = React.useState("");
  const isClosed = (value: string) => {
    const [year, month, day] = value.split("-").map(Number);
    const weekday = new Date(year, month - 1, day).getDay();
    return weekday === 0 || weekday === 6 || value === "2026-12-25" ||
      value.startsWith("2027-01-") || booked.includes(value);
  };
  return (
    <Section
      id="date-unavailable"
      numbered={false}
      title="휴무일과 마감일 막기"
      description="달력에서 주말과 성탄절, 예약이 마감된 12월 24일과 31일을 확인하세요. 20261224를 직접 입력한 뒤 Enter를 눌러도 같은 제한이 적용됩니다."
    >
      <ExampleFrame language="tsx" label="휴무일과 마감일 막기 코드" code={code}>
        <Box
          as="form"
          display="grid"
          gap={12}
          onSubmit={(event: React.FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            // 이 예시는 요청을 보내지 않습니다. 12월 30일은 제출 직전에 마감된 것으로 응답합니다.
            if (date === closingOnSubmit) {
              setServerError(
                "방금 예약이 마감된 날짜입니다. 다른 날짜를 선택해주세요."
              );
              setBooked((previous) => [...previous, closingOnSubmit]);
              setResult("");
              return;
            }
            setResult(`${date} 예약을 요청했습니다.`);
          }}
        >
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <DatePicker
              label="미팅 날짜"
              name="meetingDate"
              required
              min="2026-12-01"
              max="2027-02-26"
              isDateDisabled={isClosed}
              value={date}
              onValueChange={(value) => {
                setDate(value);
                setServerError("");
                setResult("");
              }}
              error={serverError || undefined}
              helperText="평일만 예약할 수 있습니다. 2027년 1월은 예약을 받지 않습니다. 12월 30일을 제출하면 방금 마감된 것으로 응답합니다."
            />
          </Grid>
          <div className="site-row">
            <Button type="submit">예약 요청</Button>
          </div>
        </Box>
        <p
          className="component-helper"
          role="status"
          aria-label="휴무일 예제 확정값"
        >
          확정값 {date} · 마감일 {booked.join(", ")}
        </p>
        <p className="component-helper" aria-live="polite">
          {result}
        </p>
      </ExampleFrame>
      <dl className="detail-list">
        <div>
          <dt>날짜 판단</dt>
          <dd>
            isDateDisabled는 시간대가 없는 YYYY-MM-DD 문자열을 받습니다. min·max 밖의 날짜는 묻지 않으므로 두 조건을 모두 만족하는 날짜만 확정됩니다. 렌더링할 때마다 표시한 달의 날짜와 입력값으로 호출하므로 빠르게 반환하세요.
          </dd>
        </div>
        <div>
          <dt>달력과 직접 입력</dt>
          <dd>
            막힌 날짜는 aria-disabled로 표시하고 포커스는 받습니다. 화살표·PageUp·PageDown으로 지나갈 수 있고 선택만 되지 않습니다. 직접 입력한 막힌 날짜는 onValueChange로 전달하지 않고 폼 제출을 막으며, 허용된 날짜로 고치면 오류가 사라집니다.
          </dd>
        </div>
        <div>
          <dt>제출 시점의 재확인</dt>
          <dd>
            화면을 연 뒤에 마감된 날짜는 달력이 알 수 없으므로 서버가 제출을 다시 확인해야 합니다. 이 예시에서 12월 30일을 제출하면 서버 오류를 error로 표시하고 마감일에 추가합니다. 폼 전체의 오류 요약은{" "}
            <a href="#/patterns/form/project?section=form-booking">일정 예약 예제</a>를 참고하세요.
          </dd>
        </div>
      </dl>
    </Section>
  );
}
