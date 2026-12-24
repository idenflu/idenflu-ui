import * as React from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
} from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";
import { sizes } from "../control-sizes";

export type DialogPlaygroundValues = {
  /** auto leaves size out: the dialog follows the width of its content. */
  size: "auto" | (typeof sizes)[number];
  closeOnBackdrop: boolean;
  motion: boolean;
};

export const dialogPlaygroundDefaults: DialogPlaygroundValues = {
  size: "auto",
  closeOnBackdrop: false,
  motion: true,
};

export const dialogPlaygroundControls: readonly PlaygroundControl<DialogPlaygroundValues>[] = [
  {
    name: "size",
    options: [{ value: "auto", label: "기본값" }, ...sizes.map((value) => ({ value }))],
  },
  { name: "closeOnBackdrop" },
  { name: "motion" },
];

/** Props that differ from the defaults, in the order the copied code writes them. */
export function dialogPlaygroundProps(values: DialogPlaygroundValues) {
  return {
    size: values.size === "auto" ? undefined : values.size,
    closeOnBackdrop: values.closeOnBackdrop || undefined,
    motion: values.motion ? undefined : false,
  };
}

/** The preview. dialogPlaygroundCode writes the same component for the same values. */
export function DialogPlaygroundExample({ values }: { values: DialogPlaygroundValues }) {
  const [open, setOpen] = React.useState(false);
  const descriptionId = React.useId();
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        팀원 초대 열기
      </Button>
      <Dialog {...dialogPlaygroundProps(values)} open={open} onOpenChange={setOpen} aria-describedby={descriptionId}>
        <header>
          <DialogTitle>팀원 초대</DialogTitle>
          <IconButton label="팀원 초대 닫기" onClick={() => setOpen(false)}>
            <XIcon />
          </IconButton>
        </header>
        <DialogContent>
          <p id={descriptionId}>초대한 팀원은 프로젝트의 문서를 함께 볼 수 있습니다.</p>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>확인</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function dialogPlaygroundCode(values: DialogPlaygroundValues) {
  return [
    "import { useId, useState } from 'react';",
    "import { Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton } from '@idenflu/idf-ui-react';",
    "import { XIcon } from '@idenflu/idf-ui-react/icons';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "export function DialogExample() {",
    "  const [open, setOpen] = useState(false);",
    "  const descriptionId = useId();",
    "  return (",
    "    <>",
    '      <Button variant="outline" onClick={() => setOpen(true)}>',
    "        팀원 초대 열기",
    "      </Button>",
    `      <Dialog${jsxAttributes(dialogPlaygroundProps(values))} open={open} onOpenChange={setOpen} aria-describedby={descriptionId}>`,
    "        <header>",
    "          <DialogTitle>팀원 초대</DialogTitle>",
    '          <IconButton label="팀원 초대 닫기" onClick={() => setOpen(false)}>',
    '            <XIcon />',
    "          </IconButton>",
    "        </header>",
    "        <DialogContent>",
    "          <p id={descriptionId}>초대한 팀원은 프로젝트의 문서를 함께 볼 수 있습니다.</p>",
    "        </DialogContent>",
    "        <DialogActions>",
    "          <Button onClick={() => setOpen(false)}>확인</Button>",
    "        </DialogActions>",
    "      </Dialog>",
    "    </>",
    "  );",
    "}",
  ].join("\n");
}

export function DialogPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="dialog-playground"
      numbered={false}
      title="Dialog 조합 편집기"
      description="size와 closeOnBackdrop을 바꾼 뒤 다이얼로그를 열어 비교합니다. closeOnBackdrop을 켜면 배경을 눌러 닫을 수 있고, Escape와 닫기 버튼은 항상 사용할 수 있습니다."
    >
      <PropsPlayground
        label="Dialog"
        controls={dialogPlaygroundControls}
        defaults={dialogPlaygroundDefaults}
        code={dialogPlaygroundCode}
      >
        {(values) => <DialogPlaygroundExample values={values} />}
      </PropsPlayground>
      <p className="site-caption">
        다이얼로그 크기는 브라우저 화면을 기준으로 정해집니다. 예제 너비를 바꾸면 실행 버튼이 있는 영역만 달라집니다.
      </p>
    </Section>
  );
}
