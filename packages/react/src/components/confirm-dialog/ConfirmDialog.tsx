import * as React from "react";
import { cva } from "class-variance-authority";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { Alert } from "../alert/Alert";
import { Button } from "../button/Button";
import { useLocale } from "../locale/LocaleProvider";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  type DialogProps,
} from "../dialog/Dialog";

const confirmDialogClasses = cva("idsConfirmDialog-root");

export type ConfirmDialogProps = Omit<
  DialogProps,
  | "open"
  | "defaultOpen"
  | "onOpenChange"
  | "modal"
  | "initialFocusRef"
  | "title"
  | "children"
  | "role"
> & {
  /** 열림 상태입니다. 앱이 요청 결과에 따라 바꿉니다. */
  open: boolean;
  /**
   * 취소 버튼, Escape, 배경 클릭으로 취소하면 false를 전달합니다. 확인 요청은 onConfirm으로만
   * 전달하며, pending 동안에는 호출하지 않습니다.
   */
  onOpenChange: (open: boolean) => void;
  /** 창의 제목이자 접근 가능한 이름입니다. */
  title: React.ReactNode;
  /**
   * 확인 버튼을 누르면 한 번 호출합니다. Promise를 반환하면 완료까지 중복 확인을 막습니다.
   * 처리 중 표시와 닫기 방지는 pending으로 제어합니다. 성공하면 창을 닫고 실패하면 error를 전달합니다.
   */
  onConfirm: () => void;
  /**
   * 작업의 대상과 결과를 설명하고 창의 설명으로 연결합니다.
   * @defaultValue undefined
   */
  description?: React.ReactNode;
  /**
   * 확인 버튼의 문구입니다.
   * @defaultValue 현재 언어의 dialog.confirm 문구
   */
  confirmLabel?: React.ReactNode;
  /**
   * 취소 버튼의 문구입니다.
   * @defaultValue 현재 언어의 dialog.cancel 문구
   */
  cancelLabel?: React.ReactNode;
  /**
   * error가 있을 때 확인 버튼에 표시하는 문구입니다.
   * @defaultValue 현재 언어의 dialog.retry 문구
   */
  retryLabel?: React.ReactNode;
  /**
   * pending 동안 보조 기술에 알리는 문구입니다.
   * @defaultValue 현재 언어의 dialog.pending 문구
   */
  pendingLabel?: React.ReactNode;
  /**
   * 삭제나 폐기처럼 되돌리기 어려운 작업입니다. 확인 버튼을 위험 색으로 표시하고, 열 때 취소에
   * 포커스를 두며 alertdialog로 알립니다.
   * @defaultValue false
   */
  destructive?: boolean;
  /**
   * 요청을 처리하고 있습니다. 확인 버튼에 진행 상태를 표시하고, 취소와 Escape·배경 클릭으로
   * 닫기를 막습니다.
   * @defaultValue false
   */
  pending?: boolean;
  /**
   * 실패한 이유입니다. 창 안에 알림으로 표시하며 확인 버튼으로 다시 요청합니다.
   * @defaultValue undefined
   */
  error?: React.ReactNode;
};

const shownContent = (content: React.ReactNode) =>
  content != null && typeof content !== "boolean" && content !== "";

/**
 * Confirmation of one action. The app owns the open state and runs the request; the dialog
 * sends each confirmation once and keeps itself open while it is pending. ref is the dialog.
 */
export const ConfirmDialog = React.forwardRef<
  HTMLDialogElement,
  ConfirmDialogProps
>(function ConfirmDialog({
  open,
  onOpenChange,
  title,
  onConfirm,
  description,
  confirmLabel,
  cancelLabel,
  retryLabel,
  pendingLabel,
  destructive = false,
  pending = false,
  error,
  size = "sm",
  className,
  "aria-describedby": describedBy,
  ...props
}, ref) {
  const text = useLocale().messages.dialog;
  const id = React.useId();
  const cancelButton = React.useRef<HTMLButtonElement>(null);
  const confirmButton = React.useRef<HTMLButtonElement>(null);
  // Block reentrant clicks for this event and, for async callbacks, until settlement.
  // Closing the dialog starts a new session. An older request cannot unlock that session.
  const requested = React.useRef<object | null>(null);
  useClientLayoutEffect(() => {
    if (!open) requested.current = null;
  }, [open]);
  const confirm = () => {
    const request = {};
    requested.current = request;
    const release = () => {
      if (requested.current === request) requested.current = null;
    };
    try {
      // The app owns pending and the error message. Both outcomes permit retry.
      void Promise.resolve(onConfirm()).then(release, release);
    } catch (failure) {
      release();
      throw failure;
    }
  };
  const descriptionId = shownContent(description) ? `${id}-description` : undefined;
  const errorId = shownContent(error) ? `${id}-error` : undefined;
  return (
    <Dialog
      {...props}
      ref={ref}
      size={size}
      className={confirmDialogClasses({ className })}
      role={destructive ? "alertdialog" : undefined}
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next);
      }}
      initialFocusRef={destructive ? cancelButton : confirmButton}
      aria-describedby={
        [describedBy, descriptionId].filter(Boolean).join(" ") || undefined
      }
    >
      <DialogTitle>{title}</DialogTitle>
      {(descriptionId || errorId) && (
        <DialogContent>
          {descriptionId && (
            <div className="idsConfirmDialog-description" id={descriptionId}>
              {description}
            </div>
          )}
          {errorId && (
            <Alert
              className="idsConfirmDialog-error"
              id={errorId}
              severity="danger"
              role="alert"
            >
              {error}
            </Alert>
          )}
        </DialogContent>
      )}
      <DialogActions>
        <span className="idsConfirmDialog-status" role="status">
          {pending ? pendingLabel ?? text.pending : null}
        </span>
        <Button
          ref={cancelButton}
          variant="outline"
          color="secondary"
          disabled={pending}
          onClick={() => onOpenChange(false)}
        >
          {cancelLabel ?? text.cancel}
        </Button>
        <Button
          ref={confirmButton}
          color={destructive ? "danger" : "primary"}
          loading={pending}
          aria-describedby={errorId}
          onKeyDown={(event) => {
            // A held Enter, such as the one that opened the dialog, must not confirm.
            if (event.key === "Enter" && event.repeat) event.preventDefault();
          }}
          onClick={(event) => {
            // The second click of a double click reports detail 2.
            if (!open || pending || requested.current || event.detail > 1) return;
            confirm();
          }}
        >
          {errorId ? retryLabel ?? text.retry : confirmLabel ?? text.confirm}
        </Button>
      </DialogActions>
    </Dialog>
  );
});
