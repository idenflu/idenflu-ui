import * as React from "react";
import { Box, TextArea, TextField } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";
import { sizes } from "../control-sizes";

type Size = (typeof sizes)[number];

type FieldVariant = "default" | "fill";

export type TextFieldPlaygroundValues = {
  variant: FieldVariant;
  size: Size;
  required: boolean;
  readOnly: boolean;
  error: boolean;
};

// The public defaults of TextField. size follows a parent control size and is md without one.
export const textFieldPlaygroundDefaults: TextFieldPlaygroundValues = {
  variant: "default",
  size: "md",
  required: false,
  readOnly: false,
  error: false,
};

export const textFieldPlaygroundControls: readonly PlaygroundControl<TextFieldPlaygroundValues>[] = [
  { name: "variant", options: [{ value: "default" }, { value: "fill" }] },
  { name: "size", options: sizes.map((value) => ({ value })) },
  { name: "required" },
  { name: "readOnly" },
  { name: "error" },
];

export function textFieldPlaygroundProps(values: TextFieldPlaygroundValues) {
  return {
    variant: values.variant === textFieldPlaygroundDefaults.variant ? undefined : values.variant,
    size: values.size === textFieldPlaygroundDefaults.size ? undefined : values.size,
    required: values.required || undefined,
    readOnly: values.readOnly || undefined,
    error: values.error ? "닉네임을 확인해 주세요." : undefined,
  };
}

/** The preview. The typed value stays while props change. */
export function TextFieldPlaygroundExample({ values }: { values: TextFieldPlaygroundValues }) {
  const [value, setValue] = React.useState("민트");
  return (
    <Box display="grid" gap="var(--ids-space-02)" width="100%" maxWidth="20rem">
      <TextField label="닉네임" {...textFieldPlaygroundProps(values)} value={value} onChange={(event) => setValue(event.target.value)} />
    </Box>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function textFieldPlaygroundCode(values: TextFieldPlaygroundValues) {
  return [
    "import { useState } from 'react';",
    "import { Box, TextField } from '@idenflu/idf-ui-react';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "export function TextFieldExample() {",
    "  const [value, setValue] = useState('민트');",
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-02)" width="100%" maxWidth="20rem">',
    `      <TextField label="닉네임"${jsxAttributes(textFieldPlaygroundProps(values))} value={value} onChange={(event) => setValue(event.target.value)} />`,
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function TextFieldPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="text-field-playground"
      numbered={false}
      title="TextField 조합 편집기"
      description="외형, 크기와 필수·읽기 전용·오류 상태를 바꿉니다. 입력한 값은 속성을 바꿔도 유지됩니다."
    >
      <PropsPlayground
        label="TextField"
        controls={textFieldPlaygroundControls}
        defaults={textFieldPlaygroundDefaults}
        code={textFieldPlaygroundCode}
      >
        {(values) => <TextFieldPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

export type TextAreaPlaygroundValues = {
  variant: FieldVariant;
  size: Size;
  rows: "2" | "5" | "8";
  autoHeight: boolean;
  required: boolean;
  readOnly: boolean;
  error: boolean;
};

// The public defaults of TextArea. rows is the native default.
export const textAreaPlaygroundDefaults: TextAreaPlaygroundValues = {
  variant: "default",
  size: "md",
  rows: "2",
  autoHeight: false,
  required: false,
  readOnly: false,
  error: false,
};

export const textAreaPlaygroundControls: readonly PlaygroundControl<TextAreaPlaygroundValues>[] = [
  { name: "variant", options: [{ value: "default" }, { value: "fill" }] },
  { name: "size", options: sizes.map((value) => ({ value })) },
  { name: "rows", options: [{ value: "2" }, { value: "5" }, { value: "8" }] },
  { name: "autoHeight" },
  { name: "required" },
  { name: "readOnly" },
  { name: "error" },
];

export function textAreaPlaygroundProps(values: TextAreaPlaygroundValues) {
  return {
    variant: values.variant === textAreaPlaygroundDefaults.variant ? undefined : values.variant,
    size: values.size === textAreaPlaygroundDefaults.size ? undefined : values.size,
    rows: values.rows === textAreaPlaygroundDefaults.rows ? undefined : Number(values.rows),
    autoHeight: values.autoHeight || undefined,
    required: values.required || undefined,
    readOnly: values.readOnly || undefined,
    error: values.error ? "자기소개를 확인해 주세요." : undefined,
  };
}

export function TextAreaPlaygroundExample({ values }: { values: TextAreaPlaygroundValues }) {
  const [value, setValue] = React.useState("반갑습니다.");
  return (
    <Box display="grid" gap="var(--ids-space-02)" width="100%" maxWidth="20rem">
      <TextArea label="자기소개" {...textAreaPlaygroundProps(values)} value={value} onChange={(event) => setValue(event.target.value)} />
    </Box>
  );
}

export function textAreaPlaygroundCode(values: TextAreaPlaygroundValues) {
  return [
    "import { useState } from 'react';",
    "import { Box, TextArea } from '@idenflu/idf-ui-react';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "export function TextAreaExample() {",
    "  const [value, setValue] = useState('반갑습니다.');",
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-02)" width="100%" maxWidth="20rem">',
    `      <TextArea label="자기소개"${jsxAttributes(textAreaPlaygroundProps(values))} value={value} onChange={(event) => setValue(event.target.value)} />`,
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function TextAreaPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="text-area-playground"
      numbered={false}
      title="TextArea 조합 편집기"
      description="외형, 크기, 행 수, 자동 높이와 필수·읽기 전용·오류 상태를 바꿉니다. 입력한 값은 속성을 바꿔도 유지됩니다."
    >
      <PropsPlayground
        label="TextArea"
        controls={textAreaPlaygroundControls}
        defaults={textAreaPlaygroundDefaults}
        code={textAreaPlaygroundCode}
      >
        {(values) => <TextAreaPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
