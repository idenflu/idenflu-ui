import { CodeBlock, Grid, NumberField } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";

const variants = [
  { variant: "default", title: "기본 · default", suffix: "기본" },
  { variant: "fill", title: "채움 · fill", suffix: "채움" },
] as const;

const code = `import { NumberField } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function FillNumberFieldsExample() {
  return <>
    <NumberField label="재고 · 채움" variant="fill" unit="개" />
    <NumberField label="좌석 · 채움" variant="fill" defaultValue="5" min="0" max="5" unit="석"
      helperText="최대 5석까지 입력할 수 있습니다." />
  </>;
}`;

export function NumberFieldVariantDemo() {
  return (
    <Section
      id="number-field-variant"
      title="기본과 채움 스타일"
      description={'variant="fill"은 숫자·단위·증감 버튼을 하나의 채운 영역으로 표시합니다. 최댓값에서 증가 버튼만 비활성화되어도 필드 전체는 흐려지지 않습니다.'}
    >
      <Grid
        columns={{ base: 1, sm: 2 }}
        rowGap={6}
        columnGap={8}
        alignItems="start"
        className="react-studio-field-grid"
      >
        {variants.map(({ variant, title, suffix }) => (
          <div key={variant} className="react-studio-stack">
            <h3 className="react-studio-example-title">{title}</h3>
            <NumberField label={`재고 · ${suffix}`} variant={variant} unit="개" />
            <NumberField
              label={`좌석 · ${suffix}`}
              variant={variant}
              defaultValue="5"
              min="0"
              max="5"
              unit="석"
              helperText="최대 5석까지 입력할 수 있습니다."
            />
            <NumberField
              label={`할인율 · ${suffix}`}
              variant={variant}
              defaultValue="120"
              unit="%"
              error="100 이하로 입력해주세요."
            />
            <NumberField
              label={`배송비 · ${suffix}`}
              variant={variant}
              readOnly
              defaultValue="3000"
              grouping
              unit="원"
            />
            <NumberField
              label={`적립률 · ${suffix}`}
              variant={variant}
              disabled
              defaultValue="0"
              unit="%"
            />
          </div>
        ))}
      </Grid>
      <CodeBlock code={code} language="tsx" copy aria-label="채움 스타일 숫자 입력 코드" />
    </Section>
  );
}
