import * as React from "react";
import {
  Button,
  Drawer,
  DrawerActions,
  DrawerContent,
  DrawerTitle,
  IconButton,
  type DrawerSide,
  type DrawerSize,
} from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";
import { sizes } from "../control-sizes";

export type DrawerPlaygroundValues = {
  side: DrawerSide;
  size: DrawerSize;
  closeOnBackdrop: boolean;
  motion: boolean;
};

// Unlike Dialog, Drawer closes on a backdrop click unless closeOnBackdrop is false.
export const drawerPlaygroundDefaults: DrawerPlaygroundValues = {
  side: "right",
  size: "md",
  closeOnBackdrop: true,
  motion: true,
};

export const drawerPlaygroundControls: readonly PlaygroundControl<DrawerPlaygroundValues>[] = [
  { name: "side", options: [{ value: "right" }, { value: "left" }, { value: "top" }, { value: "bottom" }] },
  { name: "size", options: [...sizes, "full"].map((value) => ({ value })) },
  { name: "closeOnBackdrop" },
  { name: "motion" },
];

/** Props that differ from the defaults, in the order the copied code writes them. */
export function drawerPlaygroundProps(values: DrawerPlaygroundValues) {
  return {
    side: values.side === drawerPlaygroundDefaults.side ? undefined : values.side,
    size: values.size === drawerPlaygroundDefaults.size ? undefined : values.size,
    closeOnBackdrop: values.closeOnBackdrop ? undefined : false,
    motion: values.motion ? undefined : false,
  };
}

/** The preview. drawerPlaygroundCode writes the same component for the same values. */
export function DrawerPlaygroundExample({ values }: { values: DrawerPlaygroundValues }) {
  const [open, setOpen] = React.useState(false);
  const descriptionId = React.useId();
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        작업 요약 열기
      </Button>
      <Drawer {...drawerPlaygroundProps(values)} open={open} onOpenChange={setOpen} aria-describedby={descriptionId}>
        <header>
          <DrawerTitle>작업 요약</DrawerTitle>
          <IconButton data-dialog-close="true" label="작업 요약 닫기" onClick={() => setOpen(false)}>
            <XIcon />
          </IconButton>
        </header>
        <DrawerContent>
          <p id={descriptionId}>이번 주에 완료한 작업은 8개, 남은 작업은 3개입니다.</p>
        </DrawerContent>
        <DrawerActions>
          <Button onClick={() => setOpen(false)}>확인</Button>
        </DrawerActions>
      </Drawer>
    </>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function drawerPlaygroundCode(values: DrawerPlaygroundValues) {
  const attributes = jsxAttributes(drawerPlaygroundProps(values));
  return [
    "import { useId, useState } from 'react';",
    "import { Button, Drawer, DrawerActions, DrawerContent, DrawerTitle, IconButton } from '@idenflu/idf-ui-react';",
    "import { XIcon } from '@idenflu/idf-ui-react/icons';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "export function DrawerExample() {",
    "  const [open, setOpen] = useState(false);",
    "  const descriptionId = useId();",
    "  return (",
    "    <>",
    '      <Button variant="outline" onClick={() => setOpen(true)}>',
    "        작업 요약 열기",
    "      </Button>",
    `      <Drawer${attributes} open={open} onOpenChange={setOpen} aria-describedby={descriptionId}>`,
    "        <header>",
    "          <DrawerTitle>작업 요약</DrawerTitle>",
    '          <IconButton data-dialog-close="true" label="작업 요약 닫기" onClick={() => setOpen(false)}>',
    '            <XIcon />',
    "          </IconButton>",
    "        </header>",
    "        <DrawerContent>",
    "          <p id={descriptionId}>이번 주에 완료한 작업은 8개, 남은 작업은 3개입니다.</p>",
    "        </DrawerContent>",
    "        <DrawerActions>",
    "          <Button onClick={() => setOpen(false)}>확인</Button>",
    "        </DrawerActions>",
    "      </Drawer>",
    "    </>",
    "  );",
    "}",
  ].join("\n");
}

export function DrawerPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="drawer-playground"
      numbered={false}
      title="Drawer 조합 편집기"
      description="side로 열리는 방향을, size로 좌우 패널의 너비나 위아래 패널의 높이를 바꿉니다. closeOnBackdrop을 끄면 배경을 눌러도 닫히지 않으며, Escape와 닫기 버튼은 항상 사용할 수 있습니다."
    >
      <PropsPlayground
        label="Drawer"
        controls={drawerPlaygroundControls}
        defaults={drawerPlaygroundDefaults}
        code={drawerPlaygroundCode}
      >
        {(values) => <DrawerPlaygroundExample values={values} />}
      </PropsPlayground>
      <p className="site-caption">
        패널은 브라우저 화면 가장자리에서 열립니다. 예제 너비를 바꾸면 실행 버튼이 있는 영역만 달라집니다.
      </p>
    </Section>
  );
}
