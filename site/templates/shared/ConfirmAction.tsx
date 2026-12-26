import * as React from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle } from "@idenflu/idf-ui-react";
import { messageOf } from "./server";

/**
 * 실행하기 전에 한 번 더 확인합니다. onConfirm이 Promise를 반환하면 끝날 때까지 창을 닫지 않고,
 * 실패하면 이유를 표시한 채 다시 시도할 수 있게 둡니다.
 */
export function ConfirmAction({ open, onClose, title, children, confirmLabel, cancelLabel = "취소", destructive = false, onConfirm }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<unknown>;
}) {
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState("");
  const cancel = React.useRef<HTMLButtonElement>(null);
  const descriptionId = React.useId();
  React.useEffect(() => {
    if (open) setError("");
  }, [open]);
  const confirm = async () => {
    setPending(true);
    setError("");
    try {
      await onConfirm();
      onClose();
    } catch (reason) {
      setError(messageOf(reason));
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog open={open} size={440} initialFocusRef={cancel} aria-describedby={descriptionId}
      onOpenChange={(next) => { if (!next && !pending) onClose(); }}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <div className="app-stack">
          <div id={descriptionId}>{children}</div>
          {error && <Alert severity="danger" role="alert">{error}</Alert>}
        </div>
      </DialogContent>
      <DialogActions>
        <Button ref={cancel} variant="outline" color="secondary" disabled={pending} onClick={onClose}>{cancelLabel}</Button>
        <Button color={destructive ? "danger" : "primary"} loading={pending} onClick={() => void confirm()}>
          {error ? "다시 시도" : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
