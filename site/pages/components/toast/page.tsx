import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Button, Toast, type ToastProps } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference, KeyboardReference } from "./api-reference";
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
        <ExampleSource id="doc-components-toast-section-2" code={usage}>
          <div className="site-sample-grid">
            <div className="site-example">
              <h3 className="site-example-title">완료 안내</h3>
              <p className="site-caption">
                작업을 방해하거나 포커스를 이동하지 않고 결과를 알립니다.
              </p>
              <div className="site-row">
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
            <div className="site-example">
              <h3 className="site-example-title">오류와 재시도</h3>
              <p className="site-caption">
                저장 실패를 재현합니다. 다시 시도하면 완료 안내로 바뀝니다.
              </p>
              <div className="site-row">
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
            <div className="site-example">
              <h3 className="site-example-title">실행 취소</h3>
              <p className="site-caption">
                초안 문서를 보관한 뒤 알림에서 실행 취소할 수 있습니다.
              </p>
              <div className="site-row">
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
          <div className="site-stack">
            <h3 className="site-example-title">배경 색상형</h3>
            <p className="site-caption">
              상태 색상으로 배경 전체를 강조합니다. 안내에는 실행 취소, 오류에는
              재시도 동작을 포함합니다.
            </p>
            <div
              className="site-row"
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
          <p className="site-caption">
            새 알림은 이전 알림을 교체합니다. 필수 오류 안내는 해당 입력란에도 함께
            표시합니다.
          </p>
          {toast && (
            <Toast
              severity={toast.severity}
              variant={toast.variant}
              onClose={dismissToast}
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
        </ExampleSource>
      </Section>
      <Section
        id="toast-usage-guide"
        numbered={false}
        title="사용 기준"
        description="작업 결과처럼 사용자의 응답 없이도 흐름을 이어 갈 수 있는 짧은 안내에 Toast를 사용합니다."
      >
        <ul>
          <li>여러 알림을 순서대로 표시하거나 자동으로 닫으려면 앱 최상위에 ToastProvider를 두고 useToast로 표시합니다.</li>
          <li>모달 Dialog나 Drawer 안에서 표시한 알림은 ToastProvider로 관리합니다. 모달이 열려 있어도 패널 위에 보이고 누를 수 있습니다. Toast를 직접 렌더링하거나 이 패키지가 아닌 모달을 쓴다면 알림이나 ToastProvider를 그 모달 안에 둡니다.</li>
          <li>입력 오류처럼 원인이 있는 위치에서 확인해야 하는 안내는 필드의 error나 화면 안의 <a className="foundation-token-link" href="#/components/alert">Alert</a>로 표시합니다.</li>
          <li>계속하기 전에 결정이 필요하다면 Toast 대신 Dialog로 확인합니다.</li>
          <li>다시 시도나 실행 취소를 알림에서만 할 수 있다면 <code>duration: null</code>로 지정해 사용자가 실행하거나 닫을 때까지 유지합니다. ToastProvider는 severity나 action을 보고 시간을 늘리지 않습니다.</li>
          <li>결과만 알리는 안내나 같은 작업을 화면에서도 할 수 있는 알림은 기본 5초를 사용합니다.</li>
        </ul>
      </Section>
      <ToastManagerDemo />
      <APIReference />
      <KeyboardReference />
    </>
  );
}

export const usage = `import { useRef, useState, type MouseEvent } from 'react';
import { Button, Toast, type ToastProps } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

type Notice = {
  message: string;
  severity: NonNullable<ToastProps['severity']>;
  variant?: ToastProps['variant'];
  action?: 'retry' | 'undo';
};

export function ToastExample() {
  const origin = useRef<HTMLButtonElement | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [archived, setArchived] = useState(false);
  // 새 알림은 이전 알림을 교체합니다. 알림은 표시될 때 포커스를 가져가지 않습니다.
  const show = (event: MouseEvent<HTMLButtonElement>, next: Notice) => {
    origin.current = event.currentTarget;
    setNotice(next);
  };
  // 알림을 닫으면 알림을 연 버튼으로 포커스를 돌려줍니다.
  const close = () => {
    setNotice(null);
    origin.current?.focus();
  };
  return <>
    <Button color="secondary" onClick={event => show(event, {
      message: '변경사항이 저장되었습니다.', severity: 'success',
    })}>알림 표시</Button>
    <Button variant="outline" onClick={event => show(event, {
      message: '저장하지 못했습니다. 다시 시도해주세요.', severity: 'danger', action: 'retry',
    })}>오류 알림 표시</Button>
    <Button variant="outline" onClick={event => {
      setArchived(true);
      show(event, { message: '초안 문서를 보관했습니다.', severity: 'info', action: 'undo' });
    }}>항목 보관</Button>
    {/* variant="fill"은 상태 색상으로 배경 전체를 강조합니다. */}
    <Button variant="outline" onClick={event => show(event, {
      message: '저장 공간이 부족합니다. 사용량을 확인해주세요.', severity: 'warning', variant: 'fill',
    })}>주의 배경 토스트</Button>
    <p role="status">{archived ? '초안 문서: 보관됨' : '초안 문서: 목록에 표시 중'}</p>
    {notice && <Toast severity={notice.severity} variant={notice.variant} onClose={close}
      action={notice.action && <Button variant="ghost" onClick={() => {
        if (notice.action === 'undo') {
          setArchived(false);
          close();
          return;
        }
        setNotice({ ...notice, message: '다시 시도해 변경사항을 저장했습니다.', severity: 'success', action: undefined });
        origin.current?.focus();
      }}>{notice.action === 'undo' ? '실행 취소' : '다시 시도'}</Button>}>
      {notice.message}
    </Toast>}
  </>;
}`;
