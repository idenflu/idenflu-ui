import { now } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { logs as sampleLogs, roles as sampleRoles, users as sampleUsers, type Log, type Permission, type Role, type User } from "./data";
import { changesOf, describe } from "./rules";

export type Access = { roles: Role[]; users: User[]; logs: Log[] };

export function createPermissionsApi(empty: boolean) {
  // 전체 관리자까지 없으면 아무도 역할을 만들 수 없으므로 빈 상태에서도 남깁니다.
  let roles: Role[] = structuredClone(empty ? sampleRoles.slice(0, 1) : sampleRoles);
  let users: User[] = structuredClone(empty ? sampleUsers.slice(0, 1) : sampleUsers);
  let logs: Log[] = empty ? [] : structuredClone(sampleLogs);
  let sequence = 100;
  const access = (): Access => ({ roles, users, logs });
  const record = (role: string, detail: string) => {
    logs = [{ id: `L-${(sequence += 1)}`, at: now(), actor: "김서연", role, detail }, ...logs];
  };
  const find = (id: string) => {
    const role = roles.find((item) => item.id === id);
    if (!role) throw new Rejection("역할을 찾을 수 없습니다. 화면을 다시 조회하세요.");
    return role;
  };
  const checkName = (name: string, id?: string) => {
    if (roles.some((role) => role.id !== id && role.name === name)) throw new Rejection("이미 있는 역할 이름입니다.", "name");
  };

  return {
    access: (signal: AbortSignal) => respond("read", access, signal),

    savePermissions: (id: string, permissions: Permission[]) => respond("write", () => {
      const role = find(id);
      if (role.system) throw new Rejection("기본 역할의 권한은 바꿀 수 없습니다.");
      const changes = changesOf(role.permissions, permissions);
      // 응답을 받지 못해 같은 요청을 다시 보내도 이력은 한 번만 남깁니다.
      if (!changes.length) return access();
      record(role.name, changes.map(describe).join(", "));
      roles = roles.map((item) => (item.id === id ? { ...item, permissions } : item));
      return access();
    }),

    /** source가 있으면 그 역할의 권한을 복사합니다. */
    createRole: (name: string, description: string, source?: string) => respond("write", () => {
      checkName(name);
      const from = source ? find(source) : undefined;
      const id = `role-${(sequence += 1)}`;
      roles = [...roles, { id, name, description, permissions: from ? [...from.permissions] : [] }];
      record(name, from ? `${from.name} 역할을 복제해 생성` : "역할 생성");
      return { access: access(), id };
    }),

    renameRole: (id: string, name: string, description: string) => respond("write", () => {
      checkName(name, id);
      const role = find(id);
      roles = roles.map((item) => (item.id === id ? { ...item, name, description } : item));
      record(name, role.name === name ? "설명 변경" : `이름 변경 (이전: ${role.name})`);
      return { access: access(), id };
    }),

    removeRole: (id: string) => respond("write", () => {
      if (users.some((user) => user.role === id)) throw new Rejection("구성원이 있는 역할은 삭제할 수 없습니다. 먼저 다른 역할로 옮겨주세요.");
      record(find(id).name, "역할 삭제");
      roles = roles.filter((role) => role.id !== id);
      return access();
    }),

    assign: (ids: readonly string[], role: string) => respond("write", () => {
      const next = users.map((user) => (ids.includes(user.id) ? { ...user, role } : user));
      if (!next.some((user) => user.role === "admin")) throw new Rejection("전체 관리자는 한 명 이상 있어야 합니다.");
      const moved = users.filter((user) => ids.includes(user.id) && user.role !== role);
      users = next;
      record(find(role).name, `${moved.map((user) => user.name).join(", ")} 구성원 추가`);
      return access();
    }),
  };
}

export type PermissionsApi = ReturnType<typeof createPermissionsApi>;
