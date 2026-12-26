import { actions, menus, type Action, type Permission } from "./data";

const viewOf = (permission: Permission): Permission => `${permission.split(":")[0]}:view`;

/** 볼 수 없는 메뉴는 고치거나 승인할 수 없으므로 조회 권한을 함께 켜고 끕니다. */
export function togglePermission(current: readonly Permission[], permission: Permission, on: boolean): Permission[] {
  if (on) return [...new Set([...current, viewOf(permission), permission])];
  const menu = permission.split(":")[0];
  return current.filter((item) => (permission === viewOf(permission) ? !item.startsWith(`${menu}:`) : item !== permission));
}

export type Change = { menu: string; added: Action[]; removed: Action[] };

/** 저장된 권한과 달라진 동작을 메뉴 순서대로 모읍니다. */
export function changesOf(before: readonly Permission[], after: readonly Permission[]): Change[] {
  return menus.flatMap((menu) => {
    const differs = (from: readonly Permission[], to: readonly Permission[]) =>
      menu.actions.filter((action) => to.includes(`${menu.id}:${action}`) && !from.includes(`${menu.id}:${action}`));
    const added = differs(before, after);
    const removed = differs(after, before);
    return added.length || removed.length ? [{ menu: menu.name, added, removed }] : [];
  });
}

const namesOf = (list: readonly Action[]) => list.map((action) => actions[action]).join("·");
export const describe = ({ menu, added, removed }: Change) =>
  [added.length && `${menu} ${namesOf(added)} 권한 추가`, removed.length && `${menu} ${namesOf(removed)} 권한 해제`].filter(Boolean).join(", ");
