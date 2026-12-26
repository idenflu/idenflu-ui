import * as React from "react";
import { Alert, Button, DataGrid, Dialog, DialogActions, DialogContent, DialogTitle, MultiSelect, Select, useToast, type DataGridColumn } from "@idenflu/idf-ui-react";
import { UserPlusIcon } from "@idenflu/idf-ui-react/icons";
import { useFocusFallback, useLast } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { Access, PermissionsApi } from "./api";
import type { Role, User } from "./data";

const columns: DataGridColumn<User>[] = [
  { id: "name", header: "이름", accessor: (row) => row.name, card: "title", minWidth: 140, flex: 1 },
  { id: "team", header: "소속", accessor: (row) => row.team, minWidth: 140, flex: 1 },
];

/** add는 다른 역할의 구성원을 이 역할로, move는 선택한 구성원을 다른 역할로 옮깁니다. */
type Mode = "add" | "move";

function AssignDialog({ api, access, role, mode, selected, onClose, onAssigned }: {
  api: PermissionsApi; access: Access; role: Role; mode: Mode | null; selected: readonly string[]; onClose: () => void; onAssigned: (access: Access, count: number, to: Role) => void;
}) {
  const shown = useLast(mode);
  const [people, setPeople] = React.useState<string[]>([]);
  const [destination, setDestination] = React.useState("");
  const [issue, setIssue] = React.useState("");
  const [failure, setFailure] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const field = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (mode) { setPeople([]); setDestination(""); setIssue(""); setFailure(""); }
  }, [mode]);
  const adding = shown === "add";
  const submit = async () => {
    if (adding ? !people.length : !destination) {
      setIssue(adding ? "추가할 구성원을 골라주세요." : "옮길 역할을 골라주세요.");
      return field.current?.focus();
    }
    const ids = adding ? people : selected;
    const to = adding ? role : access.roles.find((item) => item.id === destination)!;
    setPending(true);
    setFailure("");
    try {
      onAssigned(await api.assign(ids, to.id), ids.length, to);
      onClose();
    } catch (error) {
      setFailure(messageOf(error));
    } finally {
      setPending(false);
    }
  };
  const nameOf = (id: string) => access.roles.find((item) => item.id === id)?.name;
  return (
    <Dialog open={mode !== null} size={440} initialFocusRef={field} onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
      <DialogTitle>{adding ? "구성원 추가" : "역할 변경"}</DialogTitle>
      <DialogContent>
        <div className="app-stack">
          <p>{adding ? `고른 구성원을 ${role.name} 역할로 바꿉니다. 이전 역할의 권한은 더 이상 쓸 수 없습니다.` : `선택한 ${selected.length}명이 바로 새 역할의 권한을 갖습니다.`}</p>
          {adding
            ? <MultiSelect ref={field} label="구성원" required searchable value={people} error={issue} readOnly={pending}
                options={access.users.filter((user) => user.role !== role.id).map((user) => ({ value: user.id, label: user.name, description: `${user.team} · ${nameOf(user.role)}` }))}
                onValueChange={(value) => { setPeople(value); setIssue(""); }} />
            : <Select ref={field} label="새 역할" required value={destination} error={issue} readOnly={pending}
                options={access.roles.filter((item) => item.id !== role.id).map((item) => ({ value: item.id, label: item.name, description: item.description }))}
                onValueChange={(value) => { setDestination(value); setIssue(""); }} />}
          {failure && <Alert severity="danger" role="alert">{failure}</Alert>}
        </div>
      </DialogContent>
      <DialogActions>
        <Button variant="outline" color="secondary" disabled={pending} onClick={onClose}>취소</Button>
        <Button loading={pending} onClick={() => void submit()}>{adding ? "추가" : "변경"}</Button>
      </DialogActions>
    </Dialog>
  );
}

export function RoleMembers({ api, access, role, onChange, fallbackFocus }: {
  api: PermissionsApi; access: Access; role: Role; onChange: (access: Access) => void; fallbackFocus: React.RefObject<HTMLElement | null>;
}) {
  const toast = useToast();
  const [selected, setSelected] = React.useState<string[]>([]);
  const [mode, setMode] = React.useState<Mode | null>(null);
  const keepFocus = useFocusFallback(fallbackFocus, mode !== null);
  return (
    <>
      <DataGrid label="구성원" rows={access.users.filter((user) => user.role === role.id)} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => row.name}
        searchLabel="이름이나 소속 검색" cardBreakpoint={480} pagination={false} showDensityToggle={false} showColumnVisibility={false}
        selectable selectedRowIds={selected} onSelectedRowIdsChange={setSelected} emptyMessage="이 역할의 구성원이 없습니다."
        toolbarActions={<Button size="sm" variant="outline" color="secondary" onClick={() => setMode("add")}><UserPlusIcon />구성원 추가</Button>}
        selectionActions={<Button size="sm" variant="outline" color="secondary" onClick={() => setMode("move")}>역할 변경</Button>} />
      <AssignDialog api={api} access={access} role={role} mode={mode} selected={selected} onClose={() => setMode(null)}
        onAssigned={(next, count, to) => {
          onChange(next);
          setSelected([]);
          toast.show({ severity: "success", message: `${count}명을 ${to.name} 역할로 바꿨습니다.` });
          keepFocus();
        }} />
    </>
  );
}
