import * as React from "react";
import {
  Box,
  Button,
  type ButtonColor,
  type ButtonSize,
  type ButtonVariant,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";

export type ButtonPlaygroundValues = {
  variant: ButtonVariant;
  color: ButtonColor;
  size: ButtonSize;
  disabled: boolean;
  loading: boolean;
};

// The public defaults of Button. size follows a parent control size and is md without one.
export const buttonPlaygroundDefaults: ButtonPlaygroundValues = {
  variant: "default",
  color: "primary",
  size: "md",
  disabled: false,
  loading: false,
};

export const buttonPlaygroundControls: readonly PlaygroundControl<ButtonPlaygroundValues>[] = [
  { name: "variant", options: [{ value: "default" }, { value: "soft" }, { value: "outline" }, { value: "ghost" }, { value: "text" }] },
  { name: "color", options: [{ value: "primary" }, { value: "secondary" }, { value: "danger" }] },
  { name: "size", options: [{ value: "sm" }, { value: "md" }, { value: "lg" }] },
  { name: "disabled" },
  { name: "loading" },
];

/** Props that differ from the defaults, in the order the copied code writes them. */
export function buttonPlaygroundProps(values: ButtonPlaygroundValues) {
  return {
    variant: values.variant === buttonPlaygroundDefaults.variant ? undefined : values.variant,
    color: values.color === buttonPlaygroundDefaults.color ? undefined : values.color,
    size: values.size === buttonPlaygroundDefaults.size ? undefined : values.size,
    disabled: values.disabled || undefined,
    loading: values.loading || undefined,
  };
}

/** The preview. buttonPlaygroundCode writes the same component for the same values. */
export function ButtonPlaygroundExample({ values }: { values: ButtonPlaygroundValues }) {
  const [count, setCount] = React.useState(0);
  return (
    <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)">
      <Button {...buttonPlaygroundProps(values)} onClick={() => setCount((value) => value + 1)}>
        저장
      </Button>
      <span role="status">{count ? count + "번 눌렀습니다." : "아직 누르지 않았습니다."}</span>
    </Box>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function buttonPlaygroundCode(values: ButtonPlaygroundValues) {
  return [
    "import { useState } from 'react';",
    "import { Box, Button } from '@idenflu/idf-ui-react';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "export function ButtonExample() {",
    "  const [count, setCount] = useState(0);",
    "  return (",
    '    <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)">',
    `      <Button${jsxAttributes(buttonPlaygroundProps(values))} onClick={() => setCount((value) => value + 1)}>`,
    "        저장",
    "      </Button>",
    "      <span role=\"status\">{count ? count + '번 눌렀습니다.' : '아직 누르지 않았습니다.'}</span>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function ButtonPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="button-playground"
      numbered={false}
      title="조합 편집기"
      description="variant, color, size와 비활성·처리 중 상태를 바꾸면 미리보기와 아래 코드가 함께 바뀝니다. 복사한 코드는 같은 버튼과 누른 횟수 표시를 만들고, 링크 복사는 현재 조합을 여는 주소를 복사합니다. 코드 직접 수정을 누르면 코드를 고치면서 결과를 확인할 수 있습니다."
    >
      <PropsPlayground
        label="Button"
        controls={buttonPlaygroundControls}
        defaults={buttonPlaygroundDefaults}
        code={buttonPlaygroundCode}
        editable
      >
        {(values) => <ButtonPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
