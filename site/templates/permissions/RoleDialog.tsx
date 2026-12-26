import * as React from "react";
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextArea, TextField } from "@idenflu/idf-ui-react";
import { useLast } from "../shared/hooks";
import { Rejection, messageOf } from "../shared/server";
import type { Access, PermissionsApi } from "./api";
import type { Role } from "./data";

/** role은 복제하거나 이름을 바꿀 역할입니다. */
export type RoleEditing = { mode: "create" } | { mode: "duplicate" | "rename"; role: Role };
const titles = { create: "역할 만들기", duplicate: "역할 복제", rename: "이름과 설명 변경" };

export function RoleDialog({ api, editing, onClose, onSaved }: {
  api: PermissionsApi; editing: RoleEditing | null; onClose: () => void; onSaved: (access: Access, id: string, name: string) => void;
}) {
  const shown = useLast(editing);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [issue, setIssue] = React.useState("");
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const field = React.useRef<HTMLInputElement>(null);
  const formId = React.useId();
  React.useEffect(() => {
    if (!editing) return;
    setName(editing.mode === "create" ? "" : editing.mode === "duplicate" ? `${editing.role.name} 사본` : editing.role.name);
    setDescription(editing.mode === "create" ? "" : editing.role.description);
    setIssue("");
    setFailure("");
  }, [editing]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!shown || pending) return;
    if (!name.trim()) {
      setIssue("역할 이름을 입력해주세요.");
      return field.current?.focus();
    }
    setPending(true);
    setFailure("");
    try {
      const values = [name.trim(), description.trim()] as const;
      const saved = await (shown.mode === "rename"
        ? api.renameRole(shown.role.id, ...values)
        : api.createRole(...values, shown.mode === "duplicate" ? shown.role.id : undefined));
      onSaved(saved.access, saved.id, values[0]);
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
    <Dialog open={editing !== null} size={440} initialFocusRef={field} onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
      <DialogTitle>{titles[shown?.mode ?? "create"]}</DialogTitle>
      <DialogContent>
        <form id={formId} noValidate className="app-stack" onSubmit={(event) => void submit(event)}>
          {shown?.mode === "duplicate" && <p>{shown.role.name}의 권한을 그대로 복사합니다. 구성원은 옮기지 않습니다.</p>}
          <TextField ref={field} label="역할 이름" required maxLength={20} autoComplete="off" value={name} error={issue} readOnly={pending}
            onChange={(event) => { setName(event.target.value); setIssue(""); }} />
          <TextArea label="설명" rows={2} maxLength={80} value={description} readOnly={pending} onChange={(event) => setDescription(event.target.value)} />
          {failure && <Alert severity="danger" role="alert">{failure} 입력한 내용은 그대로 있습니다.</Alert>}
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>취소</Button>
        <Button type="submit" form={formId} loading={pending}>{shown?.mode === "rename" ? "변경" : "만들기"}</Button>
      </DialogActions>
    </Dialog>
  );
}
