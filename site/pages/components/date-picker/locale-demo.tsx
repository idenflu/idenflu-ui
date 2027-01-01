import { useState } from "react";
import {
  Box,
  Button,
  DatePicker,
  DateRangePicker,
  LocaleProvider,
  Segmented,
  ToastProvider,
  useToast,
  type DateRangeValue,
  type DateValue,
} from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

type Language = "ko" | "en";

/** Labels the app passes in are translated by the app, as in localeCode below. */
const screenText = {
  ko: {
    date: "등록일",
    period: "조회 기간",
    helper: "2024년 안에서 YYYY-MM-DD로 입력하거나 달력에서 선택합니다.",
    notify: "저장 알림 표시",
    saved: "날짜를 저장했습니다.",
  },
  en: {
    date: "Registration date",
    period: "Reporting period",
    helper: "Type a 2024 date as YYYY-MM-DD or choose one from the calendar.",
    notify: "Show save notification",
    saved: "The dates have been saved.",
  },
} as const;

function SaveNotice({ language }: { language: Language }) {
  const toast = useToast();
  const text = screenText[language];
  return (
    <Box>
      <Button
        variant="outline"
        onClick={() =>
          toast.show({ id: "locale-saved", message: text.saved, severity: "success" })
        }
      >
        {text.notify}
      </Button>
    </Box>
  );
}

export function DatePickerLocaleDemo() {
  const [language, setLanguage] = useState<Language>("ko");
  const [date, setDate] = useState<DateValue>("2024-02-29");
  const [range, setRange] = useState<DateRangeValue>(["2024-02-26", "2024-03-04"]);
  const text = screenText[language];
  return (
    <Section
      id="date-locale"
      title="언어 설정"
      description="LocaleProvider로 달력 열기 버튼, 월·요일·날짜 이름, 기본 시작일·종료일 이름, 기본 오류 문구와 알림 닫기 버튼의 언어를 함께 바꿉니다. 언어를 바꿔도 입력값과 확정값은 YYYY-MM-DD로 유지됩니다."
    >
      <Box display="grid" gap={16} minWidth={0}>
        <ExampleFrame language="tsx" label="언어 설정 예제 코드" code={localeCode}>
          <Segmented
            label="표시 언어"
            options={[
              { value: "ko", label: "한국어" },
              { value: "en", label: "English" },
            ]}
            value={language}
            onValueChange={(value) => setLanguage(value as Language)}
          />
          <Box lang={language} display="grid" gap={16} minWidth={0}>
            <LocaleProvider locale={language}>
              <Box
                display="grid"
                gridTemplateColumns="repeat(auto-fit, minmax(min(100%, 280px), 1fr))"
                gap={16}
                alignItems="start"
              >
                <DatePicker
                  label={text.date}
                  helperText={text.helper}
                  min="2024-01-01"
                  max="2024-12-31"
                  value={date}
                  onValueChange={setDate}
                />
                <DateRangePicker label={text.period} value={range} onValueChange={setRange} />
              </Box>
              <ToastProvider>
                <SaveNotice language={language} />
              </ToastProvider>
            </LocaleProvider>
          </Box>
          <p className="component-helper" role="status" aria-label="언어와 무관한 확정값">
            확정값: {date ?? "null"} / {range[0] ?? "null"} ~ {range[1] ?? "null"}
          </p>
        </ExampleFrame>
      </Box>
    </Section>
  );
}

const localeCode = `import { useState } from 'react';
import {
  Box, Button, DatePicker, DateRangePicker, LocaleProvider, Segmented,
  ToastProvider, useToast, type DateRangeValue, type DateValue,
} from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

type Language = 'ko' | 'en';

// 필드 라벨처럼 앱이 넘기는 문구는 앱에서 번역합니다.
const screenText = {
  ko: {
    date: '등록일',
    period: '조회 기간',
    helper: '2024년 안에서 YYYY-MM-DD로 입력하거나 달력에서 선택합니다.',
    notify: '저장 알림 표시',
    saved: '날짜를 저장했습니다.',
  },
  en: {
    date: 'Registration date',
    period: 'Reporting period',
    helper: 'Type a 2024 date as YYYY-MM-DD or choose one from the calendar.',
    notify: 'Show save notification',
    saved: 'The dates have been saved.',
  },
} as const;

function SaveNotice({ language }: { language: Language }) {
  const toast = useToast();
  const text = screenText[language];
  return (
    <Box>
      <Button variant="outline" onClick={() =>
        toast.show({ id: 'locale-saved', message: text.saved, severity: 'success' })}>
        {text.notify}
      </Button>
    </Box>
  );
}

export function DatePickerLocaleExample() {
  const [language, setLanguage] = useState<Language>('ko');
  const [date, setDate] = useState<DateValue>('2024-02-29');
  const [range, setRange] = useState<DateRangeValue>(['2024-02-26', '2024-03-04']);
  const text = screenText[language];
  return (
    <Box display="grid" gap={16}>
      <Segmented label="표시 언어" value={language}
        options={[{ value: 'ko', label: '한국어' }, { value: 'en', label: 'English' }]}
        onValueChange={(value) => setLanguage(value as Language)} />
      {/* 달력 열기 버튼, 월·요일·날짜 이름, 기본 오류 문구, 알림 닫기 버튼이 locale을 따릅니다. */}
      {/* 일부만 바꾸려면 messages를 함께 전달합니다. 예: messages={{ datePicker: { today: 'Go to today' } }} */}
      <Box lang={language} display="grid" gap={16}>
        <LocaleProvider locale={language}>
          <Box display="grid" gap={16} alignItems="start"
            gridTemplateColumns="repeat(auto-fit, minmax(min(100%, 280px), 1fr))">
            <DatePicker label={text.date} helperText={text.helper}
              min="2024-01-01" max="2024-12-31" value={date} onValueChange={setDate} />
            {/* startLabel·endLabel을 생략하면 locale의 시작일·종료일 이름을 사용합니다. */}
            <DateRangePicker label={text.period} value={range} onValueChange={setRange} />
          </Box>
          <ToastProvider>
            <SaveNotice language={language} />
          </ToastProvider>
        </LocaleProvider>
      </Box>
      {/* 값은 언어와 관계없이 YYYY-MM-DD 문자열입니다. */}
      <p role="status">확정값: {date ?? 'null'} / {range[0] ?? 'null'} ~ {range[1] ?? 'null'}</p>
    </Box>
  );
}`;
