import { Checkbox, CheckboxGroup, Heading, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@idenflu/idf-ui-react";
import { useMedia } from "../shared/hooks";
import { actions, menus, type Action, type Permission } from "./data";
import { togglePermission } from "./rules";

const columns = Object.keys(actions) as Action[];
const groups = [...new Set(menus.map((menu) => menu.group))].map((name) => ({ name, menus: menus.filter((menu) => menu.group === name) }));

export function PermissionTable({ value, readOnly, onChange }: { value: readonly Permission[]; readOnly: boolean; onChange: (value: Permission[]) => void }) {
  const wide = useMedia("(min-width: 721px)");
  const toggle = (permission: Permission, on: boolean) => onChange(togglePermission(value, permission, on));

  // 좁은 화면에서는 표를 옆으로 밀지 않도록 메뉴마다 항목을 늘어놓습니다.
  if (!wide) return (
    <div className="app-stack perm-groups">
      {groups.map((group) => (
        <section key={group.name} className="app-stack" aria-label={group.name}>
          <Heading as="h3" size="sm">{group.name}</Heading>
          {group.menus.map((menu) => (
            <CheckboxGroup key={menu.id} label={menu.name} orientation="horizontal" disabled={readOnly}
              value={menu.actions.filter((action) => value.includes(`${menu.id}:${action}`))}
              onValueChange={(next) => {
                const changed = menu.actions.find((action) => next.includes(action) !== value.includes(`${menu.id}:${action}`));
                if (changed) toggle(`${menu.id}:${changed}`, next.includes(changed));
              }}>
              {menu.actions.map((action) => <Checkbox key={action} value={action} label={actions[action]} />)}
            </CheckboxGroup>
          ))}
        </section>
      ))}
    </div>
  );
  return (
    <Table size="sm" className="perm-table" aria-label="메뉴별 권한">
      <TableHeader>
        <TableRow>
          <TableCell className="perm-corner">메뉴</TableCell>
          {columns.map((action) => <TableHeaderCell key={action} scope="col" className="perm-cell">{actions[action]}</TableHeaderCell>)}
        </TableRow>
      </TableHeader>
      {groups.map((group) => (
        <TableBody key={group.name}>
          <TableRow><TableCell colSpan={columns.length + 1} className="perm-group">{group.name}</TableCell></TableRow>
          {group.menus.map((menu) => (
            <TableRow key={menu.id}>
              <TableHeaderCell scope="row" className="perm-menu">{menu.name}</TableHeaderCell>
              {columns.map((action) => (
                <TableCell key={action} className="perm-cell">
                  {menu.actions.includes(action)
                    ? <Checkbox label={`${menu.name} ${actions[action]}`} hideLabel disabled={readOnly} checked={value.includes(`${menu.id}:${action}`)}
                        onChange={(event) => toggle(`${menu.id}:${action}`, event.target.checked)} />
                    : <span className="app-note"><span aria-hidden="true">–</span><span className="app-hidden">해당 없음</span></span>}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      ))}
    </Table>
  );
}
