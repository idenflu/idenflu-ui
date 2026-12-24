import * as React from "react";
import { BellIcon, DownloadIcon, SettingsIcon, TrashIcon } from "@idenflu/idf-ui-react/icons";
import { Box, IconButton, type ButtonColor, type ButtonVariant } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";

// Each icon stands for an action, so the accessible name changes with it.
const actions = {
  settings: "환경설정 열기",
  bell: "새 알림 확인",
  trash: "임시 파일 삭제",
  download: "보고서 내려받기",
} as const;

export type IconButtonPlaygroundValues = {
  icon: keyof typeof actions;
  color: ButtonColor;
  variant: ButtonVariant;
  disabled: boolean;
};

// The public defaults of IconButton.
export const iconButtonPlaygroundDefaults: IconButtonPlaygroundValues = {
  icon: "settings",
  color: "secondary",
  variant: "ghost",
  disabled: false,
};

export const iconButtonPlaygroundControls: readonly PlaygroundControl<IconButtonPlaygroundValues>[] = [
  { name: "icon", options: [{ value: "settings" }, { value: "bell" }, { value: "trash" }, { value: "download" }] },
  { name: "color", options: [{ value: "primary" }, { value: "secondary" }, { value: "danger" }] },
  { name: "variant", options: [{ value: "default" }, { value: "soft" }, { value: "outline" }, { value: "ghost" }] },
  { name: "disabled" },
];

const playgroundIcons = { settings: SettingsIcon, bell: BellIcon, trash: TrashIcon, download: DownloadIcon };

export function iconButtonPlaygroundProps(values: IconButtonPlaygroundValues) {
  return {
    color: values.color === iconButtonPlaygroundDefaults.color ? undefined : values.color,
    variant: values.variant === iconButtonPlaygroundDefaults.variant ? undefined : values.variant,
    disabled: values.disabled || undefined,
  };
}

export function IconButtonPlaygroundExample({ values }: { values: IconButtonPlaygroundValues }) {
  const [count, setCount] = React.useState(0);
  const PlaygroundIcon = playgroundIcons[values.icon];
  return (
    <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)">
      <IconButton label={actions[values.icon]} {...iconButtonPlaygroundProps(values)} onClick={() => setCount((value) => value + 1)}>
        <PlaygroundIcon />
      </IconButton>
      <span role="status">{count ? count + "번 실행했습니다." : "아직 실행하지 않았습니다."}</span>
    </Box>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function iconButtonPlaygroundCode(values: IconButtonPlaygroundValues) {
  const component = `${values.icon[0].toUpperCase()}${values.icon.slice(1)}Icon`;
  return [
    "import { useState } from 'react';",
    "import { Box, IconButton } from '@idenflu/idf-ui-react';",
    `import { ${component} } from '@idenflu/idf-ui-react/icons';`,
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "export function IconButtonExample() {",
    "  const [count, setCount] = useState(0);",
    "  return (",
    '    <Box display="flex" flexWrap="wrap" alignItems="center" gap="var(--ids-space-03)">',
    `      <IconButton label="${actions[values.icon]}"${jsxAttributes(iconButtonPlaygroundProps(values))} onClick={() => setCount((value) => value + 1)}>`,
    `        <${component} />`,
    "      </IconButton>",
    "      <span role=\"status\">{count ? count + '번 실행했습니다.' : '아직 실행하지 않았습니다.'}</span>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function IconButtonPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="icon-button-playground"
      numbered={false}
      title="조합 편집기"
      description="아이콘, 색상, 외형과 비활성 상태를 바꿉니다. 아이콘이 나타내는 동작에 맞춰 접근 가능한 이름도 바뀝니다."
    >
      <PropsPlayground
        label="IconButton"
        controls={iconButtonPlaygroundControls}
        defaults={iconButtonPlaygroundDefaults}
        code={iconButtonPlaygroundCode}
      >
        {(values) => <IconButtonPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
