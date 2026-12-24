import * as React from "react";
import {
  Box,
  DatePicker,
  DateRangePicker,
  type DatePickerProps,
  type DateRangePickerProps,
  type DateRangeValue,
  type DateValue,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";
import { sizes } from "../control-sizes";

export type DatePickerPlaygroundValues = {
  size: NonNullable<DatePickerProps["size"]>;
  variant: NonNullable<DatePickerProps["variant"]>;
  readOnly: boolean;
  disabled: boolean;
};

export type DateRangePickerPlaygroundValues = DatePickerPlaygroundValues & {
  rangeLayout: NonNullable<DateRangePickerProps["rangeLayout"]>;
};

// size follows a parent control size and is md without one.
export const datePickerPlaygroundDefaults: DatePickerPlaygroundValues = {
  size: "md",
  variant: "default",
  readOnly: false,
  disabled: false,
};

export const dateRangePickerPlaygroundDefaults: DateRangePickerPlaygroundValues = {
  ...datePickerPlaygroundDefaults,
  rangeLayout: "auto",
};

const sizeOptions = sizes.map((value) => ({ value }));
const variantOptions = [{ value: "default" }, { value: "fill" }] as const;

export const datePickerPlaygroundControls: readonly PlaygroundControl<DatePickerPlaygroundValues>[] = [
  { name: "size", options: sizeOptions },
  { name: "variant", options: variantOptions },
  { name: "readOnly" },
  { name: "disabled" },
];

export const dateRangePickerPlaygroundControls: readonly PlaygroundControl<DateRangePickerPlaygroundValues>[] = [
  { name: "rangeLayout", options: [{ value: "auto" }, { value: "inline" }, { value: "stacked" }] },
  ...datePickerPlaygroundControls,
];

/** Props that differ from the defaults, in the order the copied code writes them. */
export function datePickerPlaygroundProps(values: DatePickerPlaygroundValues) {
  return {
    size: values.size === datePickerPlaygroundDefaults.size ? undefined : values.size,
    variant: values.variant === datePickerPlaygroundDefaults.variant ? undefined : values.variant,
    readOnly: values.readOnly || undefined,
    disabled: values.disabled || undefined,
  };
}

export function dateRangePickerPlaygroundProps(values: DateRangePickerPlaygroundValues) {
  return {
    rangeLayout: values.rangeLayout === dateRangePickerPlaygroundDefaults.rangeLayout ? undefined : values.rangeLayout,
    ...datePickerPlaygroundProps(values),
  };
}

/** The preview. datePickerPlaygroundCode writes the same component for the same values. */
export function DatePickerPlaygroundExample({ values }: { values: DatePickerPlaygroundValues }) {
  // The date stays while the props change.
  const [value, setValue] = React.useState<DateValue>("2026-11-02");
  return (
    <Box display="grid" gap="var(--ids-space-02)" width="100%" maxWidth="360px" minWidth={0}>
      <DatePicker
        label="방문 예정일"
        helperText="YYYY-MM-DD 또는 숫자 8자리로 입력해주세요."
        {...datePickerPlaygroundProps(values)}
        value={value}
        onValueChange={setValue}
      />
      <span role="status">{value ? "선택한 날짜: " + value : "선택한 날짜가 없습니다."}</span>
    </Box>
  );
}

/** The preview. dateRangePickerPlaygroundCode writes the same component for the same values. */
export function DateRangePickerPlaygroundExample({ values }: { values: DateRangePickerPlaygroundValues }) {
  const [value, setValue] = React.useState<DateRangeValue>(["2026-11-02", "2026-11-06"]);
  return (
    // No max width: the field takes the width of its area, which decides the auto arrangement.
    <Box display="grid" gap="var(--ids-space-02)" width="100%" minWidth={0}>
      <DateRangePicker
        label="휴가 기간"
        {...dateRangePickerPlaygroundProps(values)}
        value={value}
        onValueChange={setValue}
      />
      <span role="status">{"선택한 기간: " + (value[0] || "미정") + " ~ " + (value[1] || "미정")}</span>
    </Box>
  );
}

// Lines are kept apart so the generators are not read as copied modules of this page.
const codeHeader = (names: string) => [
  "import { useState } from 'react';",
  `import { ${names} } from '@idenflu/idf-ui-react';`,
  "import '@idenflu/idf-ui-react/styles.css';",
  "",
];

export function datePickerPlaygroundCode(values: DatePickerPlaygroundValues) {
  return [
    ...codeHeader("Box, DatePicker, type DateValue"),
    "export function DatePickerExample() {",
    "  const [value, setValue] = useState<DateValue>('2026-11-02');",
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-02)" width="100%" maxWidth="360px" minWidth={0}>',
    "      <DatePicker",
    '        label="방문 예정일"',
    `        helperText="YYYY-MM-DD 또는 숫자 8자리로 입력해주세요."${jsxAttributes(datePickerPlaygroundProps(values))}`,
    "        value={value}",
    "        onValueChange={setValue}",
    "      />",
    "      <span role=\"status\">{value ? '선택한 날짜: ' + value : '선택한 날짜가 없습니다.'}</span>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function dateRangePickerPlaygroundCode(values: DateRangePickerPlaygroundValues) {
  return [
    ...codeHeader("Box, DateRangePicker, type DateRangeValue"),
    "export function DateRangePickerExample() {",
    "  const [value, setValue] = useState<DateRangeValue>(['2026-11-02', '2026-11-06']);",
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-02)" width="100%" minWidth={0}>',
    "      <DateRangePicker",
    `        label="휴가 기간"${jsxAttributes(dateRangePickerPlaygroundProps(values))}`,
    "        value={value}",
    "        onValueChange={setValue}",
    "      />",
    "      <span role=\"status\">{'선택한 기간: ' + (value[0] || '미정') + ' ~ ' + (value[1] || '미정')}</span>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function DatePickerPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="date-picker-playground"
      numbered={false}
      title="DatePicker 조합 편집기"
      description="크기와 외형, 읽기 전용·비활성 상태를 바꾸면서 날짜를 직접 입력하거나 달력에서 선택합니다. 속성을 바꿔도 선택한 날짜는 유지합니다."
    >
      <PropsPlayground
        label="DatePicker"
        controls={datePickerPlaygroundControls}
        defaults={datePickerPlaygroundDefaults}
        code={datePickerPlaygroundCode}
      >
        {(values) => <DatePickerPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

export function DateRangePickerPlaygroundDemos() {
  return (
    <Section
      id="date-range-picker-playground"
      numbered={false}
      title="DateRangePicker 조합 편집기"
      description="rangeLayout과 예제 너비를 바꿔 시작일과 종료일의 배치를 비교합니다. auto는 필드 폭이 18em보다 좁으면 두 줄로 바뀌고, inline과 stacked는 폭과 관계없이 배치를 유지합니다. 입력한 기간은 그대로 남습니다."
    >
      <PropsPlayground
        label="DateRangePicker"
        controls={dateRangePickerPlaygroundControls}
        defaults={dateRangePickerPlaygroundDefaults}
        code={dateRangePickerPlaygroundCode}
      >
        {(values) => <DateRangePickerPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
