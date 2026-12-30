import * as React from "react";
import {
  Button, Chip, Drawer, DrawerActions, DrawerContent, DrawerTitle, EmptyState, Heading, IconButton, Select, Table, TableBody, TableCell,
  TableHeader, TableHeaderCell, TableRow,
} from "@idenflu/idf-ui-react";
import { XIcon } from "@idenflu/idf-ui-react/icons";
import { useMedia } from "../shared/hooks";
import type { Access } from "./api";
import type { Permission, Role } from "./data";
import { Impact } from "./Impact";
import { changesOf, differencesOf, type Difference, type Holding } from "./rules";

const kinds = {
  added: { label: "추가", color: "success" },
  removed: { label: "제외", color: "danger" },
  matched: { label: "편집으로 같아짐", color: "neutral" },
} as const;
type Column = { key: string; label: string; has: (key: Permission) => boolean };

function Values({ rows, columns }: { rows: readonly Difference[]; columns: readonly Column[] }) {
  const wide = useMedia("(min-width: 721px)");
  const text = (column: Column, key: Permission) => (column.has(key) ? "있음" : "없음");
  if (!wide) return (
    <ul className="perm-differences" aria-label="권한 차이">
      {rows.map((row) => (
        <li key={row.key}>
          <span className="app-section-head"><strong>{row.menu} {row.action}</strong><Chip size="sm" color={kinds[row.kind].color}>{kinds[row.kind].label}</Chip></span>
          <dl>{columns.map((column) => <div key={column.key}><dt>{column.label}</dt><dd>{text(column, row.key)}</dd></div>)}</dl>
        </li>
      ))}
    </ul>
  );
  return (
    <Table size="sm" aria-label="권한 차이">
      <TableHeader>
        <TableRow>
          <TableHeaderCell scope="col">메뉴와 동작</TableHeaderCell>
          {columns.map((column) => <TableHeaderCell key={column.key} scope="col">{column.label}</TableHeaderCell>)}
          <TableHeaderCell scope="col">차이</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.key}>
            <TableHeaderCell scope="row">{row.menu} {row.action}</TableHeaderCell>
            {columns.map((column) => <TableCell key={column.key}>{text(column, row.key)}</TableCell>)}
            <TableCell><Chip size="sm" color={kinds[row.kind].color}>{kinds[row.kind].label}</Chip></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** 두 역할의 권한 차이를 봅니다. 조회만 하므로 편집 중인 권한은 바뀌지 않습니다. */
export function RoleCompare({ access, role, edited, open, onClose }: {
  access: Access; role: Role; edited: readonly Permission[]; open: boolean; onClose: () => void;
}) {
  const { roles, users } = access;
  const [baseId, setBaseId] = React.useState(role.id);
  const [targetId, setTargetId] = React.useState("");
  // 열 때마다 지금 편집하는 역할을 기준으로 삼습니다.
  React.useEffect(() => {
    if (!open) return;
    setBaseId(role.id);
    setTargetId((current) => (current && current !== role.id ? current : ""));
  }, [open, role.id]);
  const base = roles.find((item) => item.id === baseId) ?? role;
  const target = roles.find((item) => item.id === targetId && item.id !== base.id) ?? roles.find((item) => item.id !== base.id);
  const options = roles.map((item) => ({ value: item.id, label: item.name, description: `구성원 ${users.filter((user) => user.role === item.id).length}명` }));
  const holdingOf = (item: Role): Holding => ({ saved: item.permissions, edited: item.id === role.id ? edited : item.permissions });
  const changes = changesOf(role.permissions, edited);
  /** 편집 중인 역할은 저장값과 편집값을 나눠 표시합니다. */
  const columnsOf = (item: Role): Column[] => {
    const { saved, edited: draft } = holdingOf(item);
    return item.id === role.id && changes.length
      ? [{ key: `${item.id}-saved`, label: `${item.name} 저장값`, has: (key) => saved.includes(key) }, { key: `${item.id}-edited`, label: `${item.name} 편집값`, has: (key) => draft.includes(key) }]
      : [{ key: item.id, label: item.name, has: (key) => saved.includes(key) }];
  };
  const rows = target ? differencesOf(holdingOf(base), holdingOf(target)) : [];
  const count = (kind: Difference["kind"]) => rows.filter((row) => row.kind === kind).length;

  return (
    <Drawer open={open} size={760} onOpenChange={(next) => { if (!next) onClose(); }}>
      <header>
        <DrawerTitle>역할 비교</DrawerTitle>
        <IconButton label="역할 비교 닫기" variant="ghost" color="secondary" onClick={onClose}><XIcon /></IconButton>
      </header>
      <DrawerContent>
        {target && (
          <div className="app-stack perm-compare">
            <div className="perm-compare-roles">
              <Select label="기준 역할" value={base.id} options={options.map((option) => ({ ...option, disabled: option.value === target.id }))} onValueChange={(id) => { setTargetId(target.id); setBaseId(id); }} />
              <Button variant="outline" color="secondary" onClick={() => { setBaseId(target.id); setTargetId(base.id); }}>서로 바꾸기</Button>
              <Select label="비교할 역할" value={target.id} options={options.map((option) => ({ ...option, disabled: option.value === base.id }))} onValueChange={setTargetId} />
            </div>
            <section className="app-stack" aria-labelledby="perm-compare-title">
              <div>
                <Heading as="h3" size="sm" id="perm-compare-title">{base.name} 기준 차이</Heading>
                <p className="app-note" role="status">
                  {count("added") + count("removed") ? `추가 ${count("added")}개, 제외 ${count("removed")}개. 추가는 ${target.name}에만, 제외는 ${base.name}에만 있는 권한입니다.` : "두 역할의 권한이 같습니다."}
                </p>
              </div>
              {rows.length ? <Values rows={rows} columns={[...columnsOf(base), ...columnsOf(target)]} />
                : <EmptyState size="sm" titleAs="p" title="차이 없음" description="메뉴마다 조회, 수정, 승인과 내려받기 권한이 모두 같습니다." />}
            </section>
            {changes.length > 0 && (
              <section className="app-stack" aria-labelledby="perm-compare-draft">
                <Heading as="h3" size="sm" id="perm-compare-draft">저장하지 않은 {role.name} 변경</Heading>
                <Impact changes={changes} members={users.filter((user) => user.role === role.id)} />
              </section>
            )}
          </div>
        )}
      </DrawerContent>
      <DrawerActions>
        <Button variant="outline" color="secondary" onClick={onClose}>닫기</Button>
      </DrawerActions>
    </Drawer>
  );
}
