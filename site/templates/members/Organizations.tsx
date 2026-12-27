import * as React from "react";
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, DropdownMenu, DropdownMenuItem, IconButton, TextField, useToast,
} from "@idenflu/idf-ui-react";
import { HierarchyIcon, MoreHorizontalIcon, PlusIcon } from "@idenflu/idf-ui-react/icons";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useFocusFallback, useLast } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { Directory, MembersApi } from "./api";
import type { Organization } from "./data";
import { flatten, withDescendants } from "./tree";

/** id가 없으면 parent 아래에 새로 만듭니다. */
type Editing = { id: string | null; name: string; parent: Organization | null };

function NameDialog({ api, editing, onClose, onSaved }: {
  api: MembersApi; editing: Editing | null; onClose: () => void; onSaved: (data: Directory, message: string) => void;
}) {
  const shown = useLast(editing);
  const [name, setName] = React.useState("");
  const [error, setError] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const field = React.useRef<HTMLInputElement>(null);
  const formId = React.useId();
  React.useEffect(() => {
    if (editing) { setName(editing.name); setError(""); }
  }, [editing]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!shown || pending) return;
    const next = name.trim();
    if (!next) {
      setError("조직 이름을 입력해주세요.");
      field.current?.focus();
      return;
    }
    setPending(true);
    try {
      onSaved(await api.saveOrganization(shown.id, next, shown.parent?.id ?? null), shown.id ? `조직 이름을 ${next} 조직으로 바꿨습니다.` : `${next} 조직을 만들었습니다.`);
      onClose();
    } catch (reason) {
      setError(messageOf(reason));
      field.current?.focus();
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog open={editing !== null} size={420} initialFocusRef={field} onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
      <DialogTitle>{shown?.id ? "조직 이름 변경" : "하위 조직 추가"}</DialogTitle>
      <DialogContent>
        <form id={formId} noValidate onSubmit={(event) => void submit(event)}>
          <TextField ref={field} label="조직 이름" required maxLength={30} autoComplete="off" value={name} error={error} readOnly={pending}
            helperText={shown?.parent ? `${shown.parent.name} 아래에 표시합니다.` : undefined}
            onChange={(event) => { setName(event.target.value); setError(""); }} />
        </form>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>취소</Button>
        <Button type="submit" form={formId} loading={pending}>{shown?.id ? "변경" : "추가"}</Button>
      </DialogActions>
    </Dialog>
  );
}

export function Organizations({ api, data, onChange }: { api: MembersApi; data: Directory; onChange: (data: Directory) => void }) {
  const toast = useToast();
  const [editing, setEditing] = React.useState<Editing | null>(null);
  const [removing, setRemoving] = React.useState<Organization | null>(null);
  const removed = useLast(removing);
  const list = React.useRef<HTMLUListElement>(null);
  const keepFocus = useFocusFallback(list, removing !== null);
  const saved = (next: Directory, message: string) => {
    onChange(next);
    toast.show({ severity: "success", message });
  };
  return (
    <>
      <ul ref={list} className="mem-organizations" aria-label="조직 구조" tabIndex={-1}>
        {flatten(data.organizations).map((item) => {
          const direct = data.members.filter((member) => member.organization === item.id).length;
          const ids = withDescendants(data.organizations, item.id);
          const total = data.members.filter((member) => ids.includes(member.organization)).length;
          const children = data.organizations.some((other) => other.parent === item.id);
          const parent = data.organizations.find((other) => other.id === item.parent) ?? null;
          const blocked = children || direct > 0;
          return (
            <li key={item.id} style={{ paddingInlineStart: `calc(var(--ids-space-04) + var(--ids-space-06) * ${item.depth})` }}>
              <span className="mem-organization-name">
                <HierarchyIcon />
                <span>
                  <strong>{item.name}</strong>
                  <span className="app-sub">소속 {direct}명{children && ` · 하위 조직 포함 ${total}명`}</span>
                </span>
              </span>
              <span className="app-row">
                <Button size="sm" variant="ghost" color="secondary" aria-label={`${item.name}에 하위 조직 추가`}
                  onClick={() => setEditing({ id: null, name: "", parent: item })}><PlusIcon />하위 조직</Button>
                <DropdownMenu label={`${item.name} 관리`} placement="bottom-end"
                  trigger={<IconButton size="sm" variant="ghost" color="secondary" label={`${item.name} 관리`}><MoreHorizontalIcon /></IconButton>}
                  onSelect={(value) => (value === "rename" ? setEditing({ id: item.id, name: item.name, parent }) : setRemoving(item))}>
                  <DropdownMenuItem value="rename">이름 변경</DropdownMenuItem>
                  {item.parent && <DropdownMenuItem value="remove" color="danger" disabled={blocked}>{blocked ? "삭제 (구성원이나 하위 조직 있음)" : "삭제"}</DropdownMenuItem>}
                </DropdownMenu>
              </span>
            </li>
          );
        })}
      </ul>
      {!data.members.length && <Alert severity="info">아직 구성원이 없습니다. 하위 조직을 먼저 만든 뒤 구성원 메뉴에서 초대하세요.</Alert>}
      <NameDialog api={api} editing={editing} onClose={() => setEditing(null)} onSaved={saved} />
      <ConfirmAction open={removing !== null} onClose={() => setRemoving(null)} title={`${removed?.name ?? ""} 조직을 삭제할까요?`} confirmLabel="삭제" destructive
        onConfirm={async () => {
          if (!removed) return;
          saved(await api.removeOrganization(removed.id), `${removed.name} 조직을 삭제했습니다.`);
          keepFocus();
        }}>
        구성원이 없는 조직입니다. 삭제하면 되돌릴 수 없습니다.
      </ConfirmAction>
    </>
  );
}
