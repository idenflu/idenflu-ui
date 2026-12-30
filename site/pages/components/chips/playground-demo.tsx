import * as React from "react";
import {
  Button,
  Chip,
  type ChipColor,
  type ChipVariant,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";

/** What the Chip does: show a value, toggle with aria-pressed, or remove itself with onClose. */
export type ChipPlaygroundMode = "display" | "toggle" | "remove";

export type ChipPlaygroundValues = {
  mode: ChipPlaygroundMode;
  /** auto leaves variant out: soft for a read-only Chip, the bordered default for a button. */
  variant: ChipVariant | "auto";
  color: ChipColor;
  size: "sm" | "md" | "lg";
  shape: "rounded" | "pill";
  disabled: boolean;
};

// The public defaults of Chip. A read-only Chip without size follows its parent control.
export const chipPlaygroundDefaults: ChipPlaygroundValues = {
  mode: "display",
  variant: "auto",
  color: "neutral",
  size: "md",
  shape: "rounded",
  disabled: false,
};

const chipColors: readonly ChipColor[] = ["neutral", "info", "primary", "secondary", "success", "warning", "danger"];

export const chipPlaygroundControls: readonly PlaygroundControl<ChipPlaygroundValues>[] = [
  {
    name: "mode",
    label: "동작",
    options: [
      { value: "display", label: "표시" },
      { value: "toggle", label: "선택" },
      { value: "remove", label: "삭제" },
    ],
  },
  {
    name: "variant",
    options: [{ value: "auto", label: "기본값" }, { value: "soft" }, { value: "outline" }, { value: "tintedOutline" }, { value: "fill" }],
  },
  { name: "color", options: chipColors.map((value) => ({ value })) },
  { name: "size", options: [{ value: "sm" }, { value: "md" }, { value: "lg" }] },
  { name: "shape", options: [{ value: "rounded" }, { value: "pill" }] },
  { name: "disabled" },
];

/** Appearance props that differ from the defaults, in the order the copied code writes them. */
export function chipPlaygroundProps(values: ChipPlaygroundValues) {
  return {
    variant: values.variant === "auto" ? undefined : values.variant,
    color: values.color === chipPlaygroundDefaults.color ? undefined : values.color,
    size: values.size === chipPlaygroundDefaults.size ? undefined : values.size,
    shape: values.shape === chipPlaygroundDefaults.shape ? undefined : values.shape,
    disabled: values.disabled || undefined,
  };
}

const label = "디자인";
const closeLabel = `${label} 칩 삭제`;

/** The preview. chipPlaygroundCode writes the same component for the same values. */
export function ChipPlaygroundExample({ values }: { values: ChipPlaygroundValues }) {
  const props = chipPlaygroundProps(values);
  const [pressed, setPressed] = React.useState(false);
  const [visible, setVisible] = React.useState(true);
  const moved = React.useRef(false);
  // After the Chip is removed or shown again, focus the button that took its place.
  const focusAfterToggle = React.useCallback((button: HTMLButtonElement | null) => {
    if (button && moved.current) {
      moved.current = false;
      button.focus();
    }
  }, []);
  const toggle = () => {
    moved.current = true;
    setVisible((value) => !value);
  };

  if (values.mode === "toggle") {
    return (
      <Chip {...props} aria-pressed={pressed} onClick={() => setPressed((value) => !value)}>
        {label}
      </Chip>
    );
  }
  if (values.mode === "remove") {
    return visible ? (
      <Chip {...props} closeLabel={closeLabel} onClose={toggle} ref={focusAfterToggle}>
        {label}
      </Chip>
    ) : (
      <Button variant="outline" size="sm" onClick={toggle} ref={focusAfterToggle}>
        다시 표시
      </Button>
    );
  }
  return <Chip {...props}>{label}</Chip>;
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function chipPlaygroundCode(values: ChipPlaygroundValues) {
  const attributes = jsxAttributes(chipPlaygroundProps(values));
  const header = (react: string, names: string) => [
    ...(react ? [`import { ${react} } from 'react';`] : []),
    `import { ${names} } from '@idenflu/idf-ui-react';`,
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
  ];
  if (values.mode === "toggle") {
    return [
      ...header("useState", "Chip"),
      "export function ChipExample() {",
      "  const [pressed, setPressed] = useState(false);",
      "  return (",
      `    <Chip${attributes} aria-pressed={pressed} onClick={() => setPressed((value) => !value)}>`,
      `      ${label}`,
      "    </Chip>",
      "  );",
      "}",
    ].join("\n");
  }
  if (values.mode === "remove") {
    return [
      ...header("useRef, useState", "Button, Chip"),
      "export function ChipExample() {",
      "  const [visible, setVisible] = useState(true);",
      "  const moved = useRef(false);",
      "  // 칩을 지우거나 다시 표시한 뒤 그 자리의 버튼으로 포커스를 옮깁니다.",
      "  const focusAfterToggle = (button: HTMLButtonElement | null) => {",
      "    if (button && moved.current) {",
      "      moved.current = false;",
      "      button.focus();",
      "    }",
      "  };",
      "  const toggle = () => {",
      "    moved.current = true;",
      "    setVisible((value) => !value);",
      "  };",
      "  return visible ? (",
      `    <Chip${attributes} closeLabel="${closeLabel}" onClose={toggle} ref={focusAfterToggle}>`,
      `      ${label}`,
      "    </Chip>",
      "  ) : (",
      '    <Button variant="outline" size="sm" onClick={toggle} ref={focusAfterToggle}>',
      "      다시 표시",
      "    </Button>",
      "  );",
      "}",
    ].join("\n");
  }
  return [
    ...header("", "Chip"),
    "export function ChipExample() {",
    `  return <Chip${attributes}>${label}</Chip>;`,
    "}",
  ].join("\n");
}

// A different behavior starts from its own initial state.
const chipPlaygroundExample = (values: ChipPlaygroundValues) => (
  <ChipPlaygroundExample key={values.mode} values={values} />
);

export function ChipPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of the following Chip sections stay the same.
    <Section
      id="chip-playground"
      numbered={false}
      title="조합 편집기"
      description="동작, variant, color, size, shape와 비활성 상태를 바꾸면 미리보기와 아래 코드가 함께 바뀝니다. 선택과 삭제를 고르면 복사한 코드에 상태 처리가 들어갑니다. 링크 복사는 현재 조합을 여는 주소를 복사합니다."
    >
      <PropsPlayground
        label="Chip"
        controls={chipPlaygroundControls}
        defaults={chipPlaygroundDefaults}
        code={chipPlaygroundCode}
      >
        {chipPlaygroundExample}
      </PropsPlayground>
    </Section>
  );
}
