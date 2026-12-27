import * as React from "react";
import { Button, Chip, EmptyState, Heading, Segmented } from "@idenflu/idf-ui-react";
import type { Inspection } from "./data";
import { inspectable, openFindings, statuses, titleOf } from "./rules";

const filters = {
  todo: { label: "검사 필요", match: inspectable },
  action: { label: "시정 조치 중", match: (item: Inspection) => item.status === "action" },
  passed: { label: "합격", match: (item: Inspection) => item.status === "passed" },
  all: { label: "전체", match: () => true },
};
export type ListFilter = keyof typeof filters;

/** 목록에서 다음에 할 일을 고를 수 있도록 남은 건수를 적습니다. */
function noteOf(item: Inspection) {
  const open = openFindings(item);
  if (item.status === "action") return `조치 필요 ${open.filter((finding) => !finding.action).length}건 / 부적합 ${open.length}건`;
  if (item.status === "recheck") return `재검사 ${open.length}개 항목`;
  return `검사 항목 ${item.items.length}개`;
}

export function InspectionList({ inspections, filter, onFilterChange, returned, onReturned, onOpen, onCreate }: {
  inspections: Inspection[];
  filter: ListFilter;
  onFilterChange: (filter: ListFilter) => void;
  /** 돌아온 뒤 포커스를 둘 검사입니다. */
  returned: string | null;
  onReturned: () => void;
  onOpen: (id: string) => void;
  onCreate: () => void;
}) {
  const heading = React.useRef<HTMLHeadingElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  // 보던 검사가 목록에 남아 있으면 그 검사에서, 상태가 바뀌어 빠졌으면 목록 제목에서 이어서 탐색합니다.
  React.useEffect(() => {
    if (!returned) return;
    (list.current?.querySelector<HTMLElement>(`[data-inspection="${returned}"]`) ?? heading.current)?.focus();
    onReturned();
  }, [returned, onReturned]);
  const shown = inspections.filter(filters[filter].match).sort((a, b) => a.plannedOn.localeCompare(b.plannedOn));
  const { label } = filters[filter];
  return (
    <section className="app-stack" aria-labelledby="qc-list-title">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="qc-list-title" ref={heading} tabIndex={-1}>{label} {shown.length}건</Heading>
        <Segmented label="검사 상태" size="sm" value={filter} onValueChange={(value) => onFilterChange(value as ListFilter)}
          options={Object.entries(filters).map(([value, option]) => ({ value, label: option.label }))} />
      </div>
      {shown.length === 0 ? (
        inspections.length === 0
          ? <EmptyState titleAs="p" title="등록한 검사가 없습니다" description="제품과 로트를 등록하면 검사 항목을 불러옵니다." actions={<Button onClick={onCreate}>첫 검사 등록</Button>} />
          : <EmptyState titleAs="p" title={`${label} 상태의 검사가 없습니다`} description="다른 상태를 골라 확인하세요." />
      ) : (
        <ul className="qc-list" ref={list}>
          {shown.map((item) => (
            <li key={item.id}>
              <div className="qc-list-main">
                <button type="button" className="app-text-button" data-inspection={item.id} onClick={() => onOpen(item.id)}>{titleOf(item)}</button>
                <span className="app-sub">{item.id} · {item.kind} · {item.inspector}</span>
              </div>
              <span><span className="app-number">{item.plannedOn}</span><span className="app-sub">{noteOf(item)}</span></span>
              <Chip size="sm" color={statuses[item.status].color}>{statuses[item.status].label}</Chip>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
