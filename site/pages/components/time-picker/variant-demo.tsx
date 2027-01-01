import { Grid, TimePicker } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const variants = [
  { variant: "default", title: "기본 · default", suffix: "기본" },
  { variant: "fill", title: "채움 · fill", suffix: "채움" },
] as const;

const code = `import { TimePicker } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function FillTimePickerExample() {
  return <TimePicker label="회의 시간 · 채움" variant="fill"
    defaultValue="10:30" minuteStep={15} />;
}`;

export function TimePickerVariantDemo() {
  return (
    <Section
      id="time-picker-variant"
      title="기본과 채움 스타일"
      description={'variant="fill"은 시간 입력과 시간 선택 버튼을 하나의 채운 영역으로 표시합니다. 편집할 수 있으면 얇은 하단선을 함께 표시하고, 읽기 전용은 두 스타일 모두 같은 옅은 배경과 테두리로 표시합니다. 마우스를 올리면 전체 테두리를, 입력에 포커스하면 포커스 링을 표시하며 시간 선택 패널은 기본 스타일과 같습니다.'}
    >
      <ExampleFrame language="tsx" label="채움 스타일 시간 선택 코드" code={code}>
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
              <TimePicker
                label={`출근 시간 · ${suffix}`}
                variant={variant}
                minuteStep={15}
              />
              <TimePicker
                label={`회의 시간 · ${suffix}`}
                variant={variant}
                defaultValue="10:30"
                minuteStep={15}
              />
              <TimePicker
                label={`마감 시간 · ${suffix}`}
                variant={variant}
                defaultValue="23:30"
                error="운영 시간 안에서 선택해주세요."
              />
              <TimePicker
                label={`정산 시간 · ${suffix}`}
                variant={variant}
                defaultValue="18:00"
                readOnly
              />
              <TimePicker
                label={`점검 시간 · ${suffix}`}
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
