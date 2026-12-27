import * as React from "react";
import { Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from "@idenflu/idf-ui-react";
import { Rejection, messageOf } from "../shared/server";
import { describeQuery, type Query } from "./query";

/** 결과에 적용한 조건에 이름을 붙여 저장합니다. 실패하면 입력을 유지하고 다시 저장할 수 있게 둡니다. */
export function SaveDialog({ open, query, onClose, onSave }: {
  open: boolean; query: Query; onClose: () => void; onSave: (name: string, favorite: boolean) => Promise<void>;
}) {
  const [name, setName] = React.useState("");
  const [favorite, setFavorite] = React.useState(true);
  const [issue, setIssue] = React.useState("");
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const field = React.useRef<HTMLInputElement>(null);
  const formId = React.useId();
  React.useEffect(() => {
    if (!open) return;
    setName("");
    setFavorite(true);
    setIssue("");
    setFailure("");
  }, [open]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (!name.trim()) {
      setIssue("조건 이름을 입력해주세요.");
      return field.current?.focus();
    }
    setPending(true);
    setFailure("");
    try {
      await onSave(name.trim(), favorite);
      onClose();
    } catch (error) {
      if (error instanceof Rejection && error.field === "name") {
        setIssue(error.message);
        field.current?.focus();
      } else setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog open={open} size={440} initialFocusRef={field} onOpenChange={(next) => { if (!next && !pending) onClose(); }}>
      <DialogTitle>조건 저장</DialogTitle>
      <DialogContent>
        <form id={formId} noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
          <p className="adv-summary"><span className="app-sub">저장할 조건</span>{describeQuery(query)}</p>
          <TextField ref={field} label="조건 이름" required maxLength={20} autoComplete="off" value={name} error={issue} readOnly={pending}
            onChange={(event) => { setName(event.target.value); setIssue(""); }} />
          <Checkbox label="즐겨찾기에 추가해 검색 조건 위에 표시" checked={favorite} disabled={pending} onChange={(event) => setFavorite(event.target.checked)} />
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>취소</Button>
        <Button type="submit" form={formId} loading={pending}>{failure ? "다시 저장" : "저장"}</Button>
      </DialogActions>
    </Dialog>
  );
}
