import * as React from "react";
import { Box, NumberField, type NumberFieldProps } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";
import { sizes } from "../control-sizes";

export type NumberFieldPlaygroundValues = {
  variant: "default" | "fill";
  size: (typeof sizes)[number];
  alignment: NonNullable<NumberFieldProps["alignment"]>;
  decimals: "0" | "1" | "2";
  step: "1" | "100" | "1000";
  grouping: boolean;
  unit: boolean;
  /** Sets min and max together. */
  range: boolean;
  required: boolean;
  readOnly: boolean;
  disabled: boolean;
  error: boolean;
};

// The public defaults of NumberField. size follows a parent control size and is md without one.
export const numberFieldPlaygroundDefaults: NumberFieldPlaygroundValues = {
  variant: "default",
  size: "md",
  alignment: "end",
  decimals: "0",
  step: "1",
  grouping: false,
  unit: false,
  range: false,
  required: false,
  readOnly: false,
  disabled: false,
  error: false,
};

export const numberFieldPlaygroundControls: readonly PlaygroundControl<NumberFieldPlaygroundValues>[] = [
  { name: "variant", options: [{ value: "default" }, { value: "fill" }] },
  { name: "size", options: sizes.map((value) => ({ value })) },
  { name: "alignment", options: [{ value: "start" }, { value: "center" }, { value: "end" }] },
  { name: "decimals", options: [{ value: "0" }, { value: "1" }, { value: "2" }] },
  { name: "step", options: [{ value: "1" }, { value: "100" }, { value: "1000" }] },
  { name: "grouping" },
  { name: "unit" },
  { name: "range", label: "범위 제한(min · max)" },
  { name: "required" },
  { name: "readOnly" },
  { name: "disabled" },
  { name: "error" },
];

/** Props that differ from the defaults, in the order the copied code writes them. */
export function numberFieldPlaygroundProps(values: NumberFieldPlaygroundValues) {
  const defaults = numberFieldPlaygroundDefaults;
  return {
    variant: values.variant === defaults.variant ? undefined : values.variant,
    size: values.size === defaults.size ? undefined : values.size,
    alignment: values.alignment === defaults.alignment ? undefined : values.alignment,
    decimals: values.decimals === defaults.decimals ? undefined : Number(values.decimals),
    step: values.step === defaults.step ? undefined : values.step,
    grouping: values.grouping || undefined,
    unit: values.unit ? "원" : undefined,
    min: values.range ? "0" : undefined,
    max: values.range ? "50000" : undefined,
    required: values.required || undefined,
    readOnly: values.readOnly || undefined,
    disabled: values.disabled || undefined,
    error: values.error ? "예산이 부족합니다. 금액을 줄여 주세요." : undefined,
  };
}

/** The preview. numberFieldPlaygroundCode writes the same component for the same values. */
export function NumberFieldPlaygroundExample({ values }: { values: NumberFieldPlaygroundValues }) {
  // The confirmed value stays while the props change.
  const [amount, setAmount] = React.useState<string | null>("12500");
  return (
    <Box display="grid" gap="var(--ids-space-02)" width="100%" maxWidth="20rem">
      <NumberField label="신청 금액" {...numberFieldPlaygroundProps(values)} value={amount} onValueChange={setAmount} />
      <span role="status">{amount === null ? "입력한 값이 없습니다." : "확정한 값: " + amount}</span>
    </Box>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function numberFieldPlaygroundCode(values: NumberFieldPlaygroundValues) {
  const attributes = jsxAttributes(numberFieldPlaygroundProps(values));
  return [
    "import { useState } from 'react';",
    "import { Box, NumberField } from '@idenflu/idf-ui-react';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "export function NumberFieldExample() {",
    "  // 쉼표와 단위가 없는 문자열입니다. 비어 있으면 null입니다.",
    "  const [amount, setAmount] = useState<string | null>('12500');",
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-02)" width="100%" maxWidth="20rem">',
    `      <NumberField label="신청 금액"${attributes} value={amount} onValueChange={setAmount} />`,
    "      <span role=\"status\">{amount === null ? '입력한 값이 없습니다.' : '확정한 값: ' + amount}</span>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function NumberFieldPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="number-field-playground"
      numbered={false}
      title="조합 편집기"
      description="외형과 크기, 소수 자릿수와 증감 단위, 천 단위 쉼표를 바꿉니다. 숫자를 고치고 Enter를 누르거나 증감 버튼을 누르면 앱이 받는 값이 아래에 표시됩니다. 범위 제한을 켠 뒤 60000을 입력하면 오류를 표시하고 앞서 확정한 값을 유지합니다."
    >
      <PropsPlayground
        label="NumberField"
        controls={numberFieldPlaygroundControls}
        defaults={numberFieldPlaygroundDefaults}
        code={numberFieldPlaygroundCode}
      >
        {(values) => <NumberFieldPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
