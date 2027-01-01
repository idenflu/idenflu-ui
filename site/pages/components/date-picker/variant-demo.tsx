import { DatePicker, DateRangePicker, Grid } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const variants = [
  { variant: "default", title: "기본 · default", suffix: "기본" },
  { variant: "fill", title: "채움 · fill", suffix: "채움" },
] as const;

const code = `import { DatePicker, DateRangePicker } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function FillDatePickersExample() {
  return <>
    <DatePicker label="등록일 · 채움" variant="fill" />
    <DateRangePicker label="조회 기간 · 채움" variant="fill"
      startLabel="조회 시작일" endLabel="조회 종료일"
      defaultValue={['2026-11-02', '2026-11-06']} />
  </>;
}`;

export function DatePickerVariantDemo() {
  return (
    <Section
      id="date-picker-variant"
      title="기본과 채움 스타일"
      description={'variant="fill"은 날짜 입력과 달력 열기 버튼을 하나의 채운 영역으로 표시합니다. 기간 선택은 시작일·구분자·종료일·버튼을 함께 채웁니다. 편집할 수 있으면 얇은 하단선을 함께 표시하고, 읽기 전용은 두 스타일 모두 같은 옅은 배경과 테두리로 표시합니다. 마우스를 올리면 전체 테두리를, 입력에 포커스하면 포커스 링을 표시하며 달력은 기본 스타일과 같습니다.'}
    >
      <ExampleFrame language="tsx" label="채움 스타일 날짜 선택 코드" code={code}>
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
              <DatePicker label={`등록일 · ${suffix}`} variant={variant} />
              <DatePicker
                label={`마감일 · ${suffix}`}
                variant={variant}
                defaultValue="2026-11-12"
                error="마감일을 다시 확인해주세요."
              />
              <DateRangePicker
                label={`조회 기간 · ${suffix}`}
                variant={variant}
                startLabel={`조회 시작일 · ${suffix}`}
                endLabel={`조회 종료일 · ${suffix}`}
                defaultValue={["2026-11-02", "2026-11-06"]}
              />
              <DateRangePicker
                label={`계약 기간 · ${suffix}`}
                variant={variant}
                startLabel={`계약 시작일 · ${suffix}`}
                endLabel={`계약 종료일 · ${suffix}`}
                defaultValue={["2026-01-01", "2026-12-31"]}
                readOnly
              />
              <DatePicker
                label={`발급일 · ${suffix}`}
                variant={variant}
                disabled
              />
            </div>
          ))}
        </Grid>
      </ExampleFrame>
    </Section>
  );
}
