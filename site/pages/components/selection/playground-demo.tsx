import * as React from "react";
import { Box, Checkbox, Radio, RadioGroup, Switch, type CheckboxProps } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";
import { sizes } from "../control-sizes";

type SelectionSize = NonNullable<CheckboxProps["size"]>;

const sizeOptions = sizes.map((value) => ({ value }));

/** size and disabled that differ from the defaults, in the order the copied code writes them. */
function selectionPlaygroundProps(values: { size: SelectionSize; disabled: boolean }) {
  return {
    size: values.size === "md" ? undefined : values.size,
    disabled: values.disabled || undefined,
  };
}

// Lines are kept apart so the generators are not read as copied modules of this page.
const codeHeader = (names: string) => [
  "import { useState } from 'react';",
  `import { ${names} } from '@idenflu/idf-ui-react';`,
  "import '@idenflu/idf-ui-react/styles.css';",
  "",
];

export type CheckboxPlaygroundValues = {
  /** The state the example starts with. Using the control moves on from it. */
  selection: "unchecked" | "checked" | "indeterminate";
  size: SelectionSize;
  disabled: boolean;
};

// size follows a parent control size and is md without one.
export const checkboxPlaygroundDefaults: CheckboxPlaygroundValues = {
  selection: "unchecked",
  size: "md",
  disabled: false,
};

export const checkboxPlaygroundControls: readonly PlaygroundControl<CheckboxPlaygroundValues>[] = [
  {
    name: "selection",
    label: "처음 상태",
    options: [
      { value: "unchecked", label: "해제" },
      { value: "checked", label: "선택" },
      { value: "indeterminate", label: "중간" },
    ],
  },
  { name: "size", options: sizeOptions },
  { name: "disabled" },
];

function CheckboxState({ values }: { values: CheckboxPlaygroundValues }) {
  const [checked, setChecked] = React.useState(values.selection === "checked");
  const [indeterminate, setIndeterminate] = React.useState(values.selection === "indeterminate");
  return (
    <Box display="grid" gap="var(--ids-space-02)">
      <Checkbox
        label="모든 문서 보관"
        {...selectionPlaygroundProps(values)}
        checked={checked}
        indeterminate={indeterminate}
        onChange={(event) => {
          setChecked(event.target.checked);
          setIndeterminate(false);
        }}
      />
      <span role="status">
        {indeterminate ? "일부만 선택했습니다." : checked ? "모두 선택했습니다." : "선택하지 않았습니다."}
      </span>
    </Box>
  );
}

/** The preview. checkboxPlaygroundCode writes the same component for the same values. */
export function CheckboxPlaygroundExample({ values }: { values: CheckboxPlaygroundValues }) {
  // Another starting state starts over; size and disabled keep what the reader selected.
  return <CheckboxState key={values.selection} values={values} />;
}

export function checkboxPlaygroundCode(values: CheckboxPlaygroundValues) {
  const attributes = jsxAttributes(selectionPlaygroundProps(values));
  const mixed = values.selection === "indeterminate";
  return [
    ...codeHeader("Box, Checkbox"),
    "export function CheckboxExample() {",
    `  const [checked, setChecked] = useState(${values.selection === "checked"});`,
    ...(mixed ? ["  const [indeterminate, setIndeterminate] = useState(true);"] : []),
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-02)">',
    "      <Checkbox",
    `        label="모든 문서 보관"${attributes}`,
    "        checked={checked}",
    ...(mixed
      ? [
          "        indeterminate={indeterminate}",
          "        onChange={(event) => {",
          "          setChecked(event.target.checked);",
          "          // 직접 선택하거나 해제하면 중간 상태가 끝납니다.",
          "          setIndeterminate(false);",
          "        }}",
        ]
      : ["        onChange={(event) => setChecked(event.target.checked)}"]),
    "      />",
    '      <span role="status">',
    mixed
      ? "        {indeterminate ? '일부만 선택했습니다.' : checked ? '모두 선택했습니다.' : '선택하지 않았습니다.'}"
      : "        {checked ? '모두 선택했습니다.' : '선택하지 않았습니다.'}",
    "      </span>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

const deliveries = [
  { value: "standard", label: "일반 배송" },
  { value: "express", label: "빠른 배송" },
  { value: "pickup", label: "방문 수령" },
] as const;

export type RadioPlaygroundValues = {
  /** The Radio selected at first. none leaves the RadioGroup value null. */
  selection: "none" | (typeof deliveries)[number]["value"];
  size: SelectionSize;
  disabled: boolean;
};

export const radioPlaygroundDefaults: RadioPlaygroundValues = {
  selection: "none",
  size: "md",
  disabled: false,
};

export const radioPlaygroundControls: readonly PlaygroundControl<RadioPlaygroundValues>[] = [
  {
    name: "selection",
    label: "처음 선택",
    options: [
      { value: "none", label: "없음" },
      { value: "standard", label: "일반" },
      { value: "express", label: "빠른" },
      { value: "pickup", label: "방문" },
    ],
  },
  { name: "size", options: sizeOptions },
  { name: "disabled" },
];

function RadioState({ values }: { values: RadioPlaygroundValues }) {
  const [value, setValue] = React.useState<string | null>(values.selection === "none" ? null : values.selection);
  return (
    <RadioGroup label="수령 방법" {...selectionPlaygroundProps(values)} value={value} onValueChange={setValue}>
      {deliveries.map((item) => (
        <Radio key={item.value} label={item.label} value={item.value} />
      ))}
    </RadioGroup>
  );
}

/** The preview. radioPlaygroundCode writes the same component for the same values. */
export function RadioPlaygroundExample({ values }: { values: RadioPlaygroundValues }) {
  return <RadioState key={values.selection} values={values} />;
}

export function radioPlaygroundCode(values: RadioPlaygroundValues) {
  const attributes = jsxAttributes(selectionPlaygroundProps(values));
  return [
    ...codeHeader("Radio, RadioGroup"),
    "export function RadioExample() {",
    `  const [value, setValue] = useState<string | null>(${values.selection === "none" ? "null" : `'${values.selection}'`});`,
    "  return (",
    `    <RadioGroup label="수령 방법"${attributes} value={value} onValueChange={setValue}>`,
    ...deliveries.map((item) => `      <Radio label="${item.label}" value="${item.value}" />`),
    "    </RadioGroup>",
    "  );",
    "}",
  ].join("\n");
}

export type SwitchPlaygroundValues = {
  /** The state the example starts with. */
  checked: boolean;
  size: SelectionSize;
  disabled: boolean;
};

export const switchPlaygroundDefaults: SwitchPlaygroundValues = {
  checked: false,
  size: "md",
  disabled: false,
};

export const switchPlaygroundControls: readonly PlaygroundControl<SwitchPlaygroundValues>[] = [
  { name: "checked", label: "처음부터 켜기" },
  { name: "size", options: sizeOptions },
  { name: "disabled" },
];

function SwitchState({ values }: { values: SwitchPlaygroundValues }) {
  const [checked, setChecked] = React.useState(values.checked);
  return (
    <Box display="grid" gap="var(--ids-space-02)">
      <Switch
        label="자동 백업"
        {...selectionPlaygroundProps(values)}
        checked={checked}
        onChange={(event) => setChecked(event.target.checked)}
      />
      <span role="status">{checked ? "매일 백업합니다." : "백업하지 않습니다."}</span>
    </Box>
  );
}

/** The preview. switchPlaygroundCode writes the same component for the same values. */
export function SwitchPlaygroundExample({ values }: { values: SwitchPlaygroundValues }) {
  return <SwitchState key={String(values.checked)} values={values} />;
}

export function switchPlaygroundCode(values: SwitchPlaygroundValues) {
  return [
    ...codeHeader("Box, Switch"),
    "export function SwitchExample() {",
    `  const [checked, setChecked] = useState(${values.checked});`,
    "  return (",
    '    <Box display="grid" gap="var(--ids-space-02)">',
    "      <Switch",
    `        label="자동 백업"${jsxAttributes(selectionPlaygroundProps(values))}`,
    "        checked={checked}",
    "        onChange={(event) => setChecked(event.target.checked)}",
    "      />",
    "      <span role=\"status\">{checked ? '매일 백업합니다.' : '백업하지 않습니다.'}</span>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function CheckboxPlaygroundDemos() {
  return (
    <Section
      id="checkbox-playground"
      numbered={false}
      title="Checkbox 조합 편집기"
      description="처음 상태와 크기, 비활성 상태를 바꿔 봅니다. 중간 상태의 체크박스를 누르면 선택으로 바뀝니다. 미리보기에 포커스한 뒤 Space로도 조작할 수 있습니다."
    >
      <PropsPlayground
        label="Checkbox"
        controls={checkboxPlaygroundControls}
        defaults={checkboxPlaygroundDefaults}
        code={checkboxPlaygroundCode}
      >
        {(values) => <CheckboxPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

export function RadioPlaygroundDemos() {
  return (
    <Section
      id="radio-playground"
      numbered={false}
      title="Radio 조합 편집기"
      description="RadioGroup 안에서 하나만 선택합니다. 방향키로 항목을 옮기면 선택도 함께 바뀝니다. size와 disabled는 묶음에 지정해 모든 항목에 적용합니다."
    >
      <PropsPlayground
        label="Radio"
        controls={radioPlaygroundControls}
        defaults={radioPlaygroundDefaults}
        code={radioPlaygroundCode}
      >
        {(values) => <RadioPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

export function SwitchPlaygroundDemos() {
  return (
    <Section
      id="switch-playground"
      numbered={false}
      title="Switch 조합 편집기"
      description="처음 상태와 크기, 비활성 상태를 바꿔 봅니다. 미리보기의 스위치에 포커스한 뒤 Space로 켜고 끌 수 있습니다."
    >
      <PropsPlayground
        label="Switch"
        controls={switchPlaygroundControls}
        defaults={switchPlaygroundDefaults}
        code={switchPlaygroundCode}
      >
        {(values) => <SwitchPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

export function SelectionPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of the following sections stay the same.
    <>
      <CheckboxPlaygroundDemos />
      <RadioPlaygroundDemos />
      <SwitchPlaygroundDemos />
    </>
  );
}
