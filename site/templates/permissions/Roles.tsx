import * as React from "react";
import {
  Alert, Button, Chip, DropdownMenu, DropdownMenuItem, Heading, IconButton, Select, SelectableList, SelectableListItem, Tabs, useToast,
} from "@idenflu/idf-ui-react";
import { MoreHorizontalIcon, PlusIcon } from "@idenflu/idf-ui-react/icons";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useFocusFallback, useLast, useMedia, useUnloadGuard } from "../shared/hooks";
import type { Access, PermissionsApi } from "./api";
import { actions, type Action, type Permission } from "./data";
import { PermissionTable } from "./PermissionTable";
import { RoleDialog, type RoleEditing } from "./RoleDialog";
import { RoleMembers } from "./RoleMembers";
import { changesOf } from "./rules";

export type Draft = { role: string; permissions: Permission[] };

const Names = ({ label, list }: { label: string; list: readonly Action[] }) =>
  list.length > 0 && <Chip size="sm" color={label === "추가" ? "success" : "danger"}>{list.map((action) => actions[action]).join("·")} {label}</Chip>;

export function Roles({ api, access, onChange, roleId, onRoleChange, draft, onDraftChange }: {
  api: PermissionsApi;
  access: Access;
  onChange: (access: Access) => void;
  roleId: string;
  onRoleChange: (id: string) => void;
  draft: Draft | null;
  onDraftChange: (draft: Draft | null) => void;
}) {
  const toast = useToast();
  const wide = useMedia("(min-width: 861px)");
  const [tab, setTab] = React.useState("permissions");
  const [editing, setEditing] = React.useState<RoleEditing | null>(null);
  const [reviewing, setReviewing] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);
  const [leaving, setLeaving] = React.useState<{ next: () => void } | null>(null);
  const leave = useLast(leaving);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading, editing !== null || reviewing || removing || leaving !== null);

  const { roles, users } = access;
  const role = roles.find((item) => item.id === roleId) ?? roles[0];
  const members = users.filter((user) => user.role === role.id);
  const permissions = draft?.role === role.id ? draft.permissions : role.permissions;
  const changes = changesOf(role.permissions, permissions);
  const dirty = changes.length > 0;
  useUnloadGuard(dirty);

  const open = (id: string) => {
    onDraftChange(null);
    onRoleChange(id);
  };
  /** 저장하지 않은 권한이 있으면 버려도 되는지 먼저 확인합니다. */
  const guard = (next: () => void) => (dirty ? setLeaving({ next }) : next());
  const select = (id: string) => { if (id !== role.id) guard(() => open(id)); };

  const change = (next: Permission[]) => {
    // 앞선 알림이 화면 아래에 나타나는 저장 버튼을 가리지 않게 닫습니다.
    if (!dirty) toast.dismiss();
    onDraftChange({ role: role.id, permissions: next });
  };

  const permissionTab = (
    <div className="app-stack">
      {role.system
        ? <Alert severity="info">기본 역할이라 권한을 바꿀 수 없습니다. 비슷한 역할이 필요하면 복제해서 고치세요.</Alert>
        : <p className="app-note">수정, 승인이나 내려받기를 켜면 조회도 함께 켜집니다.</p>}
      <PermissionTable value={permissions} readOnly={!!role.system} onChange={change} />
      {dirty && (
        <div className="perm-save" role="group" aria-label="저장하지 않은 변경">
          <span>메뉴 {changes.length}개의 권한이 바뀌었습니다.</span>
          <span className="app-row">
            <Button variant="outline" color="secondary" onClick={() => { onDraftChange(null); keepFocus(); }}>되돌리기</Button>
            <Button onClick={() => setReviewing(true)}>변경 확인</Button>
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div className="app-split">
      <section className="app-stack" aria-labelledby="perm-roles">
        <div className="app-section-head">
          <Heading as="h2" size="sm" id="perm-roles">역할 {roles.length}개</Heading>
          <Button size="sm" variant="outline" color="secondary" onClick={() => guard(() => { onDraftChange(null); setEditing({ mode: "create" }); })}><PlusIcon />역할 만들기</Button>
        </div>
        {wide ? (
          <SelectableList aria-label="역할 선택">
            {roles.map((item) => (
              <SelectableListItem key={item.id} aria-pressed={item.id === role.id} onClick={() => select(item.id)}>
                <span>{item.name}</span>
                <span className="app-sub app-number">{users.filter((user) => user.role === item.id).length}명</span>
              </SelectableListItem>
            ))}
          </SelectableList>
        ) : (
          <Select label="역할" value={role.id} onValueChange={select}
            options={roles.map((item) => ({ value: item.id, label: item.name, description: `구성원 ${users.filter((user) => user.role === item.id).length}명` }))} />
        )}
      </section>

      <section className="app-stack" aria-labelledby="perm-role">
        <div className="app-section-head perm-head">
          <div>
            <Heading as="h2" size="md" id="perm-role" ref={heading} tabIndex={-1}>{role.name}</Heading>
            <p className="app-note">{role.description || "설명이 없습니다."}</p>
          </div>
          <DropdownMenu label="역할 관리" placement="bottom-end"
            trigger={<IconButton label={`${role.name} 역할 관리`} variant="outline" color="secondary"><MoreHorizontalIcon /></IconButton>}
            onSelect={(value) => guard(() => {
              onDraftChange(null);
              if (value === "remove") setRemoving(true);
              else setEditing({ mode: value as "duplicate" | "rename", role });
            })}>
            <DropdownMenuItem value="duplicate">복제</DropdownMenuItem>
            {!role.system && <DropdownMenuItem value="rename">이름과 설명 변경</DropdownMenuItem>}
            {!role.system && <DropdownMenuItem value="remove" color="danger" disabled={members.length > 0}>{members.length ? "삭제 (구성원 있음)" : "삭제"}</DropdownMenuItem>}
          </DropdownMenu>
        </div>
        <Tabs label="역할 설정" value={tab} onValueChange={setTab} items={[
          { value: "permissions", label: "메뉴 권한", content: permissionTab },
          { value: "members", label: `구성원 ${members.length}`, content: <RoleMembers key={role.id} api={api} access={access} role={role} onChange={onChange} fallbackFocus={heading} /> },
        ]} />
      </section>

      <RoleDialog api={api} editing={editing} onClose={() => setEditing(null)}
        onSaved={(next, id, name) => {
          onChange(next);
          open(id);
          toast.show({ severity: "success", message: `${name} 역할을 저장했습니다.` });
          keepFocus();
        }} />
      <ConfirmAction open={reviewing} onClose={() => setReviewing(false)} title={`${role.name} 권한을 저장할까요?`} confirmLabel="권한 저장"
        onConfirm={async () => {
          onChange(await api.savePermissions(role.id, permissions));
          onDraftChange(null);
          toast.show({ severity: "success", message: `${role.name}의 권한을 저장했습니다.` });
          keepFocus();
        }}>
        <div className="app-stack">
          <ul className="perm-changes">
            {changes.map((change) => (
              <li key={change.menu}><span>{change.menu}</span><span className="app-row"><Names label="추가" list={change.added} /><Names label="해제" list={change.removed} /></span></li>
            ))}
          </ul>
          <p>{members.length ? `${members.slice(0, 3).map((user) => user.name).join(", ")}${members.length > 3 ? ` 외 ${members.length - 3}명` : ""}에게 바로 적용합니다.` : "아직 구성원이 없어 바로 영향을 받는 사람은 없습니다."}</p>
        </div>
      </ConfirmAction>
      <ConfirmAction open={leaving !== null} onClose={() => setLeaving(null)} title="바꾼 권한을 버릴까요?" confirmLabel="버리기" cancelLabel="계속 편집" destructive
        onConfirm={() => leave?.next()}>
        {role.name}에서 바꾼 권한을 아직 저장하지 않았습니다.
      </ConfirmAction>
      <ConfirmAction open={removing} onClose={() => setRemoving(false)} title={`${role.name} 역할을 삭제할까요?`} confirmLabel="삭제" destructive
        onConfirm={async () => {
          onChange(await api.removeRole(role.id));
          open("operator");
          toast.show({ severity: "success", message: `${role.name} 역할을 삭제했습니다.` });
          keepFocus();
        }}>
        구성원이 없는 역할입니다. 삭제하면 되돌릴 수 없습니다.
      </ConfirmAction>
    </div>
  );
}
