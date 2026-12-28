import * as React from "react";
import {
  Box,
  Button,
  ConfirmDialog,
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
          <IconButton data-dialog-close="true" label="팀원 초대 닫기" onClick={() => setOpen(false)}>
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
    '          <IconButton data-dialog-close="true" label="팀원 초대 닫기" onClick={() => setOpen(false)}>',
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

export type ConfirmDialogPlaygroundValues = {
  destructive: boolean;
  /** Whether the first request of each opening fails. Trying again always succeeds. */
  result: "success" | "error";
  size: (typeof sizes)[number];
  closeOnBackdrop: boolean;
  motion: boolean;
};

export const confirmDialogPlaygroundDefaults: ConfirmDialogPlaygroundValues = {
  destructive: false,
  result: "success",
  size: "sm",
  closeOnBackdrop: false,
  motion: true,
};

export const confirmDialogPlaygroundControls: readonly PlaygroundControl<ConfirmDialogPlaygroundValues>[] = [
  { name: "destructive" },
  { name: "result", label: "요청 결과", options: [{ value: "success", label: "성공" }, { value: "error", label: "첫 요청 실패" }] },
  { name: "size", options: sizes.map((value) => ({ value })) },
  { name: "closeOnBackdrop" },
  { name: "motion" },
];

/** Props that differ from the defaults, in the order the copied code writes them. */
export function confirmDialogPlaygroundProps(values: ConfirmDialogPlaygroundValues) {
  return {
    destructive: values.destructive || undefined,
    size: values.size === confirmDialogPlaygroundDefaults.size ? undefined : values.size,
    closeOnBackdrop: values.closeOnBackdrop || undefined,
    motion: values.motion ? undefined : false,
  };
}

const confirmDialogText = (destructive: boolean) => destructive
  ? {
      trigger: "프로젝트 삭제", title: "프로젝트를 삭제할까요?", description: "연결된 일정도 함께 삭제되며 되돌릴 수 없습니다.",
      confirm: "삭제", done: "프로젝트를 삭제했습니다.", failed: "서버에 연결할 수 없어 삭제하지 못했습니다. 다시 시도해주세요.",
    }
  : {
      trigger: "검토 요청", title: "팀에 검토를 요청할까요?", description: "프로젝트를 팀 검토함에 보냅니다.",
      confirm: "요청", done: "검토를 요청했습니다.", failed: "서버에 연결할 수 없어 요청하지 못했습니다. 다시 시도해주세요.",
    };

const confirmRequest = (fail = false) => new Promise<void>((resolve, reject) => {
  setTimeout(() => (fail ? reject(new Error("request failed")) : resolve()), 1000);
});

/** The preview. confirmDialogPlaygroundCode writes the same component for the same values. */
export function ConfirmDialogPlaygroundExample({ values }: { values: ConfirmDialogPlaygroundValues }) {
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState("");
  const [result, setResult] = React.useState("");
  const text = confirmDialogText(values.destructive);
  async function confirm() {
    setPending(true);
    setError("");
    try {
      // An error on screen means this is another try.
      await confirmRequest(values.result === "error" && !error);
      setResult(text.done);
      setOpen(false);
    } catch {
      setError(text.failed);
    }
    setPending(false);
  }
  return (
    <Box display="grid" justifyItems="center" gap="var(--ids-space-02)">
      <Button
        variant="outline"
        color={values.destructive ? "danger" : undefined}
        onClick={() => {
          setError("");
          setResult("");
          setOpen(true);
        }}
      >
        {text.trigger}
      </Button>
      <span role="status">{result}</span>
      <ConfirmDialog
        {...confirmDialogPlaygroundProps(values)}
        open={open}
        onOpenChange={setOpen}
        title={text.title}
        description={text.description}
        confirmLabel={text.confirm}
        pending={pending}
        error={error}
        onConfirm={confirm}
      />
    </Box>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function confirmDialogPlaygroundCode(values: ConfirmDialogPlaygroundValues) {
  const text = confirmDialogText(values.destructive), fails = values.result === "error";
  return [
    "import { useState } from 'react';",
    "import { Box, Button, ConfirmDialog } from '@idenflu/idf-ui-react';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "// 실제 앱에서는 서버에 요청하는 코드로 바꿉니다.",
    ...(fails ? [
      "const request = (fail: boolean) => new Promise<void>((resolve, reject) => {",
      "  setTimeout(() => (fail ? reject(new Error('request failed')) : resolve()), 1000);",
      "});",
    ] : [
      "const request = () => new Promise<void>((resolve) => {",
      "  setTimeout(resolve, 1000);",
      "});",
    ]),
    "",
    "export function ConfirmDialogExample() {",
    "  const [open, setOpen] = useState(false);",
    "  const [pending, setPending] = useState(false);",
    "  const [error, setError] = useState('');",
    "  const [result, setResult] = useState('');",
    "",
    "  async function confirm() {",
    "    setPending(true);",
    "    setError('');",
    "    try {",
    ...(fails ? [
      "      // 창을 열고 처음 보낸 요청만 실패합니다. 오류가 보일 때 누르면 다시 시도입니다.",
      "      await request(!error);",
    ] : ["      await request();"]),
    `      setResult('${text.done}');`,
    "      setOpen(false);",
    "    } catch {",
    `      setError('${text.failed}');`,
    "    }",
    "    setPending(false);",
    "  }",
    "",
    "  return (",
    '    <Box display="grid" justifyItems="center" gap="var(--ids-space-02)">',
    "      <Button",
    '        variant="outline"',
    ...(values.destructive ? ['        color="danger"'] : []),
    "        onClick={() => {",
    "          setError('');",
    "          setResult('');",
    "          setOpen(true);",
    "        }}",
    "      >",
    `        ${text.trigger}`,
    "      </Button>",
    '      <span role="status">{result}</span>',
    `      <ConfirmDialog${jsxAttributes(confirmDialogPlaygroundProps(values))}`,
    "        open={open}",
    "        onOpenChange={setOpen}",
    `        title="${text.title}"`,
    `        description="${text.description}"`,
    `        confirmLabel="${text.confirm}"`,
    "        pending={pending}",
    "        error={error}",
    "        onConfirm={confirm}",
    "      />",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function ConfirmDialogPlaygroundDemos() {
  return (
    // Unnumbered, so the numbered addresses of later sections stay the same.
    <Section
      id="confirm-dialog-playground"
      numbered={false}
      title="ConfirmDialog 조합 편집기"
      description="창을 열어 확인을 누르면 1초 동안 처리합니다. ‘첫 요청 실패’를 고르면 오류가 창 안에 표시되고 다시 시도하면 성공합니다. destructive를 켜면 처음 포커스가 취소 버튼에 놓입니다."
    >
      <PropsPlayground
        label="ConfirmDialog"
        controls={confirmDialogPlaygroundControls}
        defaults={confirmDialogPlaygroundDefaults}
        code={confirmDialogPlaygroundCode}
      >
        {(values) => (
          // The result of the other action does not stay beside this one.
          <ConfirmDialogPlaygroundExample key={String(values.destructive)} values={values} />
        )}
      </PropsPlayground>
    </Section>
  );
}
