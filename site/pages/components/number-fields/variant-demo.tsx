import * as React from "react";
import { Grid, NumberField } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const variants = [
  { variant: "default", title: "기본 · default", suffix: "기본" },
  { variant: "fill", title: "채움 · fill", suffix: "채움" },
] as const;

const discountError = (value: string | null) =>
  value !== null && Number(value) > 100 ? "100 이하로 입력해주세요." : undefined;

const code = `import { useState } from 'react';
import { NumberField } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function FillNumberFieldsExample() {
  // 확정된 값으로 오류를 다시 계산하므로 100 이하로 고치면 오류가 사라집니다.
  const [discount, setDiscount] = useState<string | null>('120');
  const discountError = discount !== null && Number(discount) > 100
    ? '100 이하로 입력해주세요.'
    : undefined;
  return <>
    <NumberField label="재고 · 채움" variant="fill" unit="개" />
    <NumberField label="좌석 · 채움" variant="fill" defaultValue="5" min="0" max="5" unit="석"
      helperText="최대 5석까지 입력할 수 있습니다." />
    <NumberField label="할인율 · 채움" variant="fill" defaultValue="120" unit="%"
      error={discountError} onValueChange={setDiscount} />
  </>;
}`;

// The error follows the committed value: correcting it to 100 or less clears the message,
// outline and aria-invalid together, and committing a larger value shows them again.
function DiscountField({ variant, suffix }: Pick<(typeof variants)[number], "variant" | "suffix">) {
  const [discount, setDiscount] = React.useState<string | null>("120");
  return (
    <NumberField
      label={`할인율 · ${suffix}`}
      variant={variant}
      defaultValue="120"
      unit="%"
      error={discountError(discount)}
      onValueChange={setDiscount}
    />
  );
}

export function NumberFieldVariantDemo() {
  return (
    <Section
      id="number-field-variant"
      title="기본과 채움 스타일"
      description={'variant="fill"은 숫자·단위·증감 버튼을 하나의 채운 영역과 하단선으로 표시합니다. 읽기 전용은 두 스타일 모두 같은 옅은 배경과 테두리로 표시합니다. 최댓값에서 증가 버튼만 비활성화되어도 필드 전체는 흐려지지 않습니다.'}
    >
      <ExampleFrame language="tsx" label="채움 스타일 숫자 입력 코드" code={code}>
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
              <DiscountField variant={variant} suffix={suffix} />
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
      </ExampleFrame>
    </Section>
  );
}
