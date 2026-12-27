import * as React from "react";
import { Box, MultiSelect, SearchSelect, Select } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";
import { sizes } from "../control-sizes";

type Size = (typeof sizes)[number];

const regions = [
  { value: "seoul", label: "서울" },
  { value: "busan", label: "부산" },
  { value: "jeju", label: "제주" },
];

export type SelectPlaygroundValues = {
  variant: "default" | "fill";
  size: Size;
  clearable: boolean;
  disabled: boolean;
};

// The public defaults of Select. size follows a parent control size and is md without one.
export const selectPlaygroundDefaults: SelectPlaygroundValues = {
  variant: "default",
  size: "md",
  clearable: false,
  disabled: false,
};

export const selectPlaygroundControls: readonly PlaygroundControl<SelectPlaygroundValues>[] = [
  { name: "variant", options: [{ value: "default" }, { value: "fill" }] },
  { name: "size", options: sizes.map((value) => ({ value })) },
  { name: "clearable" },
  { name: "disabled" },
];

export function selectPlaygroundProps(values: SelectPlaygroundValues) {
  return {
    variant: values.variant === selectPlaygroundDefaults.variant ? undefined : values.variant,
    size: values.size === selectPlaygroundDefaults.size ? undefined : values.size,
    clearable: values.clearable || undefined,
    disabled: values.disabled || undefined,
  };
}

/** The preview. The selection stays while props change. */
export function SelectPlaygroundExample({ values }: { values: SelectPlaygroundValues }) {
  const [value, setValue] = React.useState("seoul");
  return (
    <Box display="grid" gap="var(--ids-space-02)" width="100%" maxWidth="20rem">
      <Select label="근무 지역" {...selectPlaygroundProps(values)} options={regions} value={value} onValueChange={setValue} />
      <span role="status">선택값: {value || "없음"}</span>
    </Box>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
const exampleHeader = (component: "Select" | "SearchSelect" | "MultiSelect", options = regions) => [
  "import { useState } from 'react';",
  `import { Box, ${component} } from '@idenflu/idf-ui-react';`,
  "import '@idenflu/idf-ui-react/styles.css';",
  "",
  "const options = [",
  ...options.map((option) => `  { value: '${option.value}', label: '${option.label}' },`),
  "];",
  "",
];

export function selectPlaygroundCode(values: SelectPlaygroundValues) {
  return [
    ...exampleHeader("Select"),
    "export function SelectExample() {",
    "  const [value, setValue] = useState('seoul');",
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-02)" width="100%" maxWidth="20rem">',
    `      <Select label="근무 지역"${jsxAttributes(selectPlaygroundProps(values))} options={options} value={value} onValueChange={setValue} />`,
    "      <span role=\"status\">선택값: {value || '없음'}</span>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function SelectPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="select-playground"
      numbered={false}
      title="Select 조합 편집기"
      description="크기, 외형, 선택 지우기와 비활성 상태를 바꿉니다. 고른 값은 속성을 바꿔도 유지됩니다."
    >
      <PropsPlayground
        label="Select"
        controls={selectPlaygroundControls}
        defaults={selectPlaygroundDefaults}
        code={selectPlaygroundCode}
      >
        {(values) => <SelectPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

const partners = [
  { value: "hanbit", label: "한빛 물류" },
  { value: "hangang", label: "한강 유통" },
  { value: "narae", label: "나래 상사" },
  { value: "dasan", label: "다산 정밀" },
  { value: "haneul", label: "하늘 포장" },
  { value: "seohae", label: "서해 운송" },
];

export type SearchSelectPlaygroundValues = SelectPlaygroundValues & {
  /** The choice for an empty value, 지정 안 함. */
  emptyOption: boolean;
  allowCustomValue: boolean;
  checkbox: boolean;
  readOnly: boolean;
};

export const searchSelectPlaygroundDefaults: SearchSelectPlaygroundValues = {
  ...selectPlaygroundDefaults,
  emptyOption: false,
  allowCustomValue: false,
  checkbox: false,
  readOnly: false,
};

export const searchSelectPlaygroundControls: readonly PlaygroundControl<SearchSelectPlaygroundValues>[] = [
  { name: "variant", options: [{ value: "default" }, { value: "fill" }] },
  { name: "size", options: sizes.map((value) => ({ value })) },
  { name: "clearable" },
  { name: "emptyOption", label: "emptyOptionLabel (지정 안 함)" },
  { name: "allowCustomValue" },
  { name: "checkbox" },
  { name: "readOnly" },
  { name: "disabled" },
];

export function searchSelectPlaygroundProps(values: SearchSelectPlaygroundValues) {
  const { disabled, ...shared } = selectPlaygroundProps(values);
  return {
    ...shared,
    emptyOptionLabel: values.emptyOption ? "지정 안 함" : undefined,
    allowCustomValue: values.allowCustomValue || undefined,
    checkbox: values.checkbox || undefined,
    readOnly: values.readOnly || undefined,
    disabled,
  };
}

/** The preview. The choice stays while props change. */
export function SearchSelectPlaygroundExample({ values }: { values: SearchSelectPlaygroundValues }) {
  const [value, setValue] = React.useState("hanbit");
  return (
    <Box display="grid" gap="var(--ids-space-02)" width="100%" maxWidth="20rem">
      <SearchSelect
        label="거래처"
        placeholder="거래처 이름 검색"
        {...searchSelectPlaygroundProps(values)}
        options={partners}
        value={value}
        onValueChange={setValue}
      />
      <span role="status">선택값: {value || "없음"}</span>
    </Box>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function searchSelectPlaygroundCode(values: SearchSelectPlaygroundValues) {
  return [
    ...exampleHeader("SearchSelect", partners),
    "export function SearchSelectExample() {",
    "  const [value, setValue] = useState('hanbit');",
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-02)" width="100%" maxWidth="20rem">',
    `      <SearchSelect label="거래처" placeholder="거래처 이름 검색"${jsxAttributes(searchSelectPlaygroundProps(values))} options={options} value={value} onValueChange={setValue} />`,
    "      <span role=\"status\">선택값: {value || '없음'}</span>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function SearchSelectPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="search-select-playground"
      numbered={false}
      title="SearchSelect 조합 편집기"
      description="거래처 이름을 입력해 찾습니다. allowCustomValue를 켜면 목록에 없는 이름도 그대로 남고, emptyOptionLabel은 목록 맨 앞에 선택을 비우는 항목을 넣습니다."
    >
      <PropsPlayground
        label="SearchSelect"
        controls={searchSelectPlaygroundControls}
        defaults={searchSelectPlaygroundDefaults}
        code={searchSelectPlaygroundCode}
      >
        {(values) => <SearchSelectPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

// Both controls expose the same configuration. Each editor keeps its own state.
export const multiSelectPlaygroundDefaults = selectPlaygroundDefaults;
export const multiSelectPlaygroundControls = selectPlaygroundControls;

/** The preview. The selection stays while props change. */
export function MultiSelectPlaygroundExample({ values }: { values: SelectPlaygroundValues }) {
  const [value, setValue] = React.useState<string[]>(["seoul"]);
  return (
    <Box display="grid" gap="var(--ids-space-02)" width="100%" maxWidth="20rem">
      <MultiSelect label="방문 지역" {...selectPlaygroundProps(values)} options={regions} value={value} onValueChange={setValue} />
      <span role="status">선택값: {value.join(", ") || "없음"}</span>
    </Box>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function multiSelectPlaygroundCode(values: SelectPlaygroundValues) {
  return [
    ...exampleHeader("MultiSelect"),
    "export function MultiSelectExample() {",
    "  const [value, setValue] = useState<string[]>(['seoul']);",
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-02)" width="100%" maxWidth="20rem">',
    `      <MultiSelect label="방문 지역"${jsxAttributes(selectPlaygroundProps(values))} options={options} value={value} onValueChange={setValue} />`,
    "      <span role=\"status\">선택값: {value.join(', ') || '없음'}</span>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function MultiSelectPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="multi-select-playground"
      numbered={false}
      title="MultiSelect 조합 편집기"
      description="여러 지역을 고른 뒤 크기, 외형, 선택 지우기와 비활성 상태를 바꿉니다."
    >
      <PropsPlayground
        label="MultiSelect"
        controls={multiSelectPlaygroundControls}
        defaults={multiSelectPlaygroundDefaults}
        code={multiSelectPlaygroundCode}
      >
        {(values) => <MultiSelectPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
