import { useState } from "react";
import {
  Box,
  Button,
  Switch,
  ToastProvider,
  useToast,
} from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

/** Matches toastManagerCode below so the copied module behaves like this demo. */
function ToastActions() {
  const toast = useToast();
  const [saved, setSaved] = useState(0);
  const [archived, setArchived] = useState(false);

  return (
    <Box display="grid" gap={12} minWidth={0}>
      <Box display="flex" flexWrap="wrap" gap={8} role="group" aria-label="연속 알림 예시">
        <Button
          variant="outline"
          onClick={() => {
            const count = saved + 1;
            setSaved(count);
            toast.show({ message: `변경사항 ${count}건을 저장했습니다.`, severity: "success" });
          }}
        >
          저장
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            toast.show({
              id: "upload",
              message: "파일을 업로드하지 못했습니다.",
              severity: "danger",
              duration: null,
              action: (
                <Button
                  variant="ghost"
                  onClick={() =>
                    toast.update("upload", {
                      message: "다시 시도해 파일을 업로드했습니다.",
                      severity: "success",
                      action: undefined,
                      duration: undefined,
                    })
                  }
                >
                  다시 시도
                </Button>
              ),
            })
          }
        >
          업로드
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setArchived(true);
            toast.show({
              id: "archive",
              message: "보고서 초안을 보관했습니다.",
              duration: null,
              action: (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setArchived(false);
                    toast.dismiss("archive");
                  }}
                >
                  실행 취소
                </Button>
              ),
            });
          }}
        >
          보관
        </Button>
        <Button variant="ghost" color="secondary" onClick={() => toast.dismiss()}>
          모두 닫기
        </Button>
      </Box>
      <p role="status" aria-label="보관 상태">
        {archived ? "보고서 초안 · 보관됨" : "보고서 초안 · 목록에 표시 중"}
      </p>
    </Box>
  );
}

export function ToastManagerDemo() {
  const [autoClose, setAutoClose] = useState(true);
  return (
    <Section
      id="toast-manager"
      title="여러 알림 관리"
      description="ToastProvider는 알림을 표시한 순서대로 쌓고, 동시에 3개를 넘으면 순서대로 대기시킵니다. 같은 id는 새 알림을 추가하지 않고 기존 알림을 갱신합니다. 마우스를 올리거나 알림 안에 포커스가 있는 동안에는 자동으로 닫히지 않습니다."
    >
      <Box display="grid" gap={16} minWidth={0}>
        <ExampleFrame language="tsx" label="여러 알림 관리 예제 코드" code={toastManagerCode}>
          <Switch
            label="5초 뒤 자동으로 닫기"
            checked={autoClose}
            onChange={(event) => setAutoClose(event.target.checked)}
          />
          <ToastProvider duration={autoClose ? 5000 : null}>
            <ToastActions />
          </ToastProvider>
        </ExampleFrame>
      </Box>
    </Section>
  );
}

const toastManagerCode = `import { useState } from 'react';
import { Box, Button, Switch, ToastProvider, useToast } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

function ToastActions() {
  const toast = useToast();
  const [saved, setSaved] = useState(0);
  const [archived, setArchived] = useState(false);

  return (
    <Box display="grid" gap={12}>
      <Box display="flex" flexWrap="wrap" gap={8} role="group" aria-label="연속 알림 예시">
        {/* id가 없으면 알림이 차례로 쌓입니다. */}
        <Button variant="outline" onClick={() => {
          const count = saved + 1;
          setSaved(count);
          toast.show({ message: \`변경사항 \${count}건을 저장했습니다.\`, severity: 'success' });
        }}>
          저장
        </Button>
        {/* 같은 id는 기존 알림을 갱신합니다. 다시 시도가 알림에만 있으므로 닫을 때까지 유지합니다. */}
        <Button variant="outline" onClick={() => toast.show({
          id: 'upload',
          message: '파일을 업로드하지 못했습니다.',
          severity: 'danger',
          duration: null,
          action: (
            <Button variant="ghost" onClick={() => toast.update('upload', {
              message: '다시 시도해 파일을 업로드했습니다.',
              severity: 'success',
              action: undefined,
              duration: undefined,
            })}>
              다시 시도
            </Button>
          ),
        })}>
          업로드
        </Button>
        {/* 실행 취소가 유일한 복구 수단이므로 자동으로 닫지 않습니다. */}
        <Button variant="outline" onClick={() => {
          setArchived(true);
          toast.show({
            id: 'archive',
            message: '보고서 초안을 보관했습니다.',
            duration: null,
            action: (
              <Button variant="ghost" onClick={() => {
                setArchived(false);
                toast.dismiss('archive');
              }}>
                실행 취소
              </Button>
            ),
          });
        }}>
          보관
        </Button>
        <Button variant="ghost" color="secondary" onClick={() => toast.dismiss()}>
          모두 닫기
        </Button>
      </Box>
      <p role="status" aria-label="보관 상태">
        {archived ? '보고서 초안 · 보관됨' : '보고서 초안 · 목록에 표시 중'}
      </p>
    </Box>
  );
}

export function ToastManagerExample() {
  const [autoClose, setAutoClose] = useState(true);
  return (
    <Box display="grid" gap={16}>
      <Switch label="5초 뒤 자동으로 닫기" checked={autoClose} onChange={(event) => setAutoClose(event.target.checked)} />
      {/* 앱 최상위에 한 번 두고, 하위 컴포넌트에서 useToast()로 알림을 표시합니다. */}
      <ToastProvider duration={autoClose ? 5000 : null}>
        <ToastActions />
      </ToastProvider>
    </Box>
  );
}`;
