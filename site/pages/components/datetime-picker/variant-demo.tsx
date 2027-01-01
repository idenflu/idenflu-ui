import { DateTimePicker, DateTimeRangePicker, Grid } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const variants = [
  { variant: "default", title: "기본 · default", suffix: "기본" },
  { variant: "fill", title: "채움 · fill", suffix: "채움" },
] as const;

const code = `import { DateTimePicker, DateTimeRangePicker } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function FillDateTimePickersExample() {
  return <>
    <DateTimePicker label="게시 일시 · 채움" variant="fill" minuteStep={15} />
    <DateTimeRangePicker label="점검 기간 · 채움" variant="fill"
      startLabel="점검 시작 일시" endLabel="점검 종료 일시"
      defaultValue={['2026-11-12T09:00', '2026-11-12T17:30']} minuteStep={15} />
  </>;
}`;

export function DateTimeVariantDemo() {
  return (
    <Section
      id="datetime-picker-variant"
      title="기본과 채움 스타일"
      description={'variant="fill"은 일시 입력과 선택 버튼을 하나의 채운 영역으로 표시합니다. 기간 선택은 시작·구분자·종료·버튼을 함께 채웁니다. 편집할 수 있으면 얇은 하단선을 함께 표시하고, 읽기 전용은 두 스타일 모두 같은 옅은 배경과 테두리로 표시합니다. 마우스를 올리면 전체 테두리를, 입력에 포커스하면 포커스 링을 표시하며 달력과 시간 선택 패널은 기본 스타일과 같습니다.'}
    >
      <ExampleFrame language="tsx" label="채움 스타일 일시 선택 코드" code={code}>
        <Grid
          container
          columns={{ xs: 1, sm: 2 }}
          rowGap={24}
          columnGap={32}
          alignItems="start"
          className="site-field-grid"
        >
          {variants.map(({ variant, title, suffix }) => (
            <div key={variant} className="site-stack">
              <h3 className="site-example-title">{title}</h3>
              <DateTimePicker
                label={`게시 일시 · ${suffix}`}
                variant={variant}
                minuteStep={15}
              />
              <DateTimePicker
                label={`발송 일시 · ${suffix}`}
                variant={variant}
                defaultValue="2026-11-12T14:30"
                error="현재 이후의 일시를 선택해주세요."
              />
              <DateTimeRangePicker
                label={`점검 기간 · ${suffix}`}
                variant={variant}
                startLabel={`점검 시작 일시 · ${suffix}`}
                endLabel={`점검 종료 일시 · ${suffix}`}
                defaultValue={["2026-11-12T09:00", "2026-11-12T17:30"]}
                minuteStep={15}
              />
              <DateTimeRangePicker
                label={`행사 기간 · ${suffix}`}
                variant={variant}
                startLabel={`행사 시작 일시 · ${suffix}`}
                endLabel={`행사 종료 일시 · ${suffix}`}
                defaultValue={["2026-11-12T10:00", "2026-11-14T18:00"]}
                readOnly
              />
              <DateTimePicker
                label={`마감 일시 · ${suffix}`}
                variant={variant}
                defaultValue="2026-11-12T18:00"
                disabled
              />
            </div>
          ))}
        </Grid>
      </ExampleFrame>
    </Section>
  );
}
