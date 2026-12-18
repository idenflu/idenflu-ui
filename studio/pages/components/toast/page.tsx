import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Button, Toast, type ToastProps } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";
import { ToastManagerDemo } from "./manager-demo";

export function ToastDemos() {
  const [archived, setArchived] = React.useState(false);
  const [toast, setToast] = React.useState<{
    message: string;
    severity: NonNullable<ToastProps["severity"]>;
    variant?: ToastProps["variant"];
    action?: "retry" | "undo";
  } | null>(null);
  const toastOrigin = React.useRef<HTMLButtonElement | null>(null);
  const restoreToastFocus = React.useRef(false);
  React.useEffect(() => {
    if (!toast && restoreToastFocus.current) {
      restoreToastFocus.current = false;
      toastOrigin.current?.focus();
    }
  }, [toast]);
  const dismissToast = () => {
    restoreToastFocus.current = true;
    setToast(null);
  };

  return (
    <>
      <Section
        title="토스트"
        description="작업 결과를 짧게 알립니다. 아래 예시는 화면 오른쪽 아래에 하나씩 표시되며, 직접 닫을 때까지 유지됩니다."
      >
        <div className="react-studio-sample-grid">
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">완료 안내</h3>
            <p className="react-studio-caption">
              작업을 방해하거나 포커스를 이동하지 않고 결과를 알립니다.
            </p>
            <div className="react-studio-row">
              <Button
                color="secondary"
                onClick={(event) => {
                  toastOrigin.current = event.currentTarget;
                  setToast({
                    message: "변경사항이 저장되었습니다.",
                    severity: "success",
                  });
                }}
              >
                알림 표시
              </Button>
            </div>
          </div>
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">오류와 재시도</h3>
            <p className="react-studio-caption">
              저장 실패를 재현합니다. 다시 시도하면 완료 안내로 바뀝니다.
            </p>
            <div className="react-studio-row">
              <Button
                variant="outline"
                onClick={(event) => {
                  toastOrigin.current = event.currentTarget;
                  setToast({
                    message: "저장하지 못했습니다. 다시 시도해주세요.",
                    severity: "danger",
                    action: "retry",
                  });
                }}
              >
                오류 알림 표시
              </Button>
            </div>
          </div>
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">실행 취소</h3>
            <p className="react-studio-caption">
              초안 문서를 보관한 뒤 알림에서 실행 취소할 수 있습니다.
            </p>
            <div className="react-studio-row">
              <Button
                variant="outline"
                onClick={(event) => {
                  toastOrigin.current = event.currentTarget;
                  setArchived(true);
                  setToast({
                    message: "초안 문서를 보관했습니다.",
                    severity: "info",
                    action: "undo",
                  });
                }}
              >
                항목 보관
              </Button>
            </div>
            <p role="status" className="component-helper">
              {archived ? "초안 문서 · 보관됨" : "초안 문서 · 목록에 표시 중"}
            </p>
          </div>
        </div>
        <div className="react-studio-stack">
          <h3 className="react-studio-example-title">배경 색상형</h3>
          <p className="react-studio-caption">
            상태 색상으로 배경 전체를 강조합니다. 안내에는 실행 취소, 오류에는
            재시도 동작을 포함합니다.
          </p>
          <div
            className="react-studio-row"
            role="group"
            aria-label="배경 색상 토스트 예시"
          >
            <Button
              variant="outline"
              onClick={(event) => {
                toastOrigin.current = event.currentTarget;
                setToast({
                  message: "변경사항이 저장되었습니다.",
                  severity: "success",
                  variant: "fill",
                });
              }}
            >
              성공 배경 토스트
            </Button>
            <Button
              variant="outline"
              onClick={(event) => {
                toastOrigin.current = event.currentTarget;
                setArchived(true);
                setToast({
                  message: "초안 문서를 보관했습니다.",
                  severity: "info",
                  variant: "fill",
                  action: "undo",
                });
              }}
            >
              안내 배경 토스트
            </Button>
            <Button
              variant="outline"
              onClick={(event) => {
                toastOrigin.current = event.currentTarget;
                setToast({
                  message: "저장 공간이 부족합니다. 사용량을 확인해주세요.",
                  severity: "warning",
                  variant: "fill",
                });
              }}
            >
              주의 배경 토스트
            </Button>
            <Button
              variant="outline"
              onClick={(event) => {
                toastOrigin.current = event.currentTarget;
                setToast({
                  message: "저장하지 못했습니다. 다시 시도해주세요.",
                  severity: "danger",
                  variant: "fill",
                  action: "retry",
                });
              }}
            >
              오류 배경 토스트
            </Button>
          </div>
        </div>
        <p className="react-studio-caption">
          새 알림은 이전 알림을 교체합니다. 필수 오류 안내는 해당 입력란에도 함께
          표시합니다.
        </p>
        {toast && (
          <Toast
            severity={toast.severity}
            variant={toast.variant}
            onDismiss={dismissToast}
            action={
              toast.action && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (toast.action === "undo") {
                      setArchived(false);
                      dismissToast();
                    } else {
                      setToast({
                        message: "다시 시도해 변경사항을 저장했습니다.",
                        severity: "success",
                        variant: toast.variant,
                      });
                      toastOrigin.current?.focus();
                    }
                  }}
                >
                  {toast.action === "undo" ? "실행 취소" : "다시 시도"}
                </Button>
              )
            }
          >
            {toast.message}
          </Toast>
        )}
        <ExampleSource id="doc-components-toast-section-2" code={usage} />
      </Section>
      <ToastManagerDemo />
      <APIReference />
    </>
  );
}

export const usage = `import { useRef, useState } from 'react';
import { Button, Toast } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ToastExample() {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return <>
    <Button ref={trigger} onClick={() => setOpen(true)}>알림 표시</Button>
    {open && <Toast severity="success" onDismiss={() => {
      setOpen(false);
      trigger.current?.focus();
    }}>
      변경사항이 저장되었습니다.
    </Toast>}
  </>;
}`;
