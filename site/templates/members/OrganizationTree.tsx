import * as React from "react";
import { Button, Heading, IconButton } from "@idenflu/idf-ui-react";
import { KeyboardArrowDownIcon, KeyboardArrowRightIcon } from "@idenflu/idf-ui-react/icons";
import type { Organization } from "./data";
import { withDescendants } from "./tree";

/**
 * 조직을 고르는 버튼과 하위 조직을 펼치는 버튼을 나눕니다. 접어도 고른 조직은 바뀌지 않으며, 고른 조직이
 * 접힌 상위 조직 안에 있으면 그 상위 조직에 이름을 적습니다.
 */
export function OrganizationTree({ organizations, value, countOf, onSelect }: {
  organizations: readonly Organization[]; value: string; countOf: (id: string) => number; onSelect: (id: string) => void;
}) {
  const parents = organizations.filter((item) => organizations.some((other) => other.parent === item.id)).map((item) => item.id);
  const [closed, setClosed] = React.useState<readonly string[]>([]);
  const selected = organizations.find((item) => item.id === value);
  const toggle = (id: string, open: boolean) => setClosed((current) => (open ? current.filter((item) => item !== id) : [...current, id]));
  const allClosed = parents.every((id) => closed.includes(id));

  const renderLevel = (parent: string | null, depth: number) => (
    <ul className="mem-tree" aria-label={parent === null ? "조직 선택" : undefined}>
      {organizations.filter((item) => item.parent === parent).map((item) => {
        const branch = parents.includes(item.id), open = branch && !closed.includes(item.id);
        const hidden = branch && !open && item.id !== value && withDescendants(organizations, item.id).includes(value);
        return (
          <li key={item.id}>
            <div className="mem-tree-row" data-selected={item.id === value || undefined} style={{ paddingInlineStart: `calc(var(--ids-space-04) * ${depth})` }}>
              {branch ? (
                <IconButton size="sm" variant="ghost" color="secondary" aria-expanded={open} label={`${item.name} 하위 조직 ${open ? "접기" : "펼치기"}`} onClick={() => toggle(item.id, !open)}>
                  {open ? <KeyboardArrowDownIcon /> : <KeyboardArrowRightIcon />}
                </IconButton>
              ) : <span className="mem-tree-space" />}
              <button type="button" className="mem-tree-item" aria-pressed={item.id === value} onClick={() => onSelect(item.id)}
                onKeyDown={(event) => {
                  if (branch && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
                    event.preventDefault();
                    toggle(item.id, event.key === "ArrowRight");
                  }
                }}>
                <span>{item.name}{hidden && <span className="app-sub">{selected?.name} 선택됨</span>}</span>
                <span className="app-sub app-number">{countOf(item.id)}명</span>
              </button>
            </div>
            {open && renderLevel(item.id, depth + 1)}
          </li>
        );
      })}
    </ul>
  );
  return (
    <section className="app-stack" aria-labelledby="mem-organizations">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="mem-organizations">조직</Heading>
        {parents.length > 0 && (
          <Button size="sm" variant="ghost" color="secondary" onClick={() => setClosed(allClosed ? [] : parents)}>{allClosed ? "모두 펼치기" : "모두 접기"}</Button>
        )}
      </div>
      {renderLevel(null, 0)}
    </section>
  );
}
