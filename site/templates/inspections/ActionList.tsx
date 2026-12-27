import * as React from "react";
import { Chip, EmptyState, Heading, Segmented } from "@idenflu/idf-ui-react";
import type { Inspection } from "./data";
import { itemOf, roundName, titleOf } from "./rules";

export type ActionFilter = "open" | "all";
const options = [{ value: "open", label: "조치 필요" }, { value: "all", label: "전체" }];

/** 여러 검사에서 나온 부적합을 모아, 조치할 항목부터 처리하게 합니다. */
export function ActionList({ inspections, filter, onFilterChange, returned, onReturned, onOpen }: {
  inspections: Inspection[];
  filter: ActionFilter;
  onFilterChange: (filter: ActionFilter) => void;
  returned: string | null;
  onReturned: () => void;
  onOpen: (id: string) => void;
}) {
  const heading = React.useRef<HTMLHeadingElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  React.useEffect(() => {
    if (!returned) return;
    (list.current?.querySelector<HTMLElement>(`[data-inspection="${returned}"]`) ?? heading.current)?.focus();
    onReturned();
  }, [returned, onReturned]);
  const shown = inspections.flatMap((inspection) => inspection.findings.map((finding) => ({ inspection, finding })))
    .filter(({ finding }) => filter === "all" || !finding.action);
  const label = filter === "open" ? "조치 필요" : "부적합";
  return (
    <section className="app-stack" aria-labelledby="qc-actions-title">
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="qc-actions-title" ref={heading} tabIndex={-1}>{label} {shown.length}건</Heading>
        <Segmented label="조치 상태" size="sm" options={options} value={filter} onValueChange={(value) => onFilterChange(value as ActionFilter)} />
      </div>
      {shown.length === 0 ? (
        <EmptyState titleAs="p" title={filter === "open" ? "조치할 부적합이 없습니다" : "기록한 부적합이 없습니다"} description="검사에서 부적합으로 판정한 항목이 여기에 나타납니다." />
      ) : (
        <ul className="qc-list" ref={list}>
          {shown.map(({ inspection, finding }) => (
            <li key={finding.id}>
              <div className="qc-list-main">
                <button type="button" className="app-text-button" data-inspection={inspection.id} onClick={() => onOpen(inspection.id)}>
                  {itemOf(inspection, finding.itemId).name} · {finding.reason}
                </button>
                <span className="app-sub">{titleOf(inspection)} · {roundName(finding.round)}</span>
              </div>
              <span>{finding.action ? <>{finding.action.owner}<span className="app-sub">{finding.action.doneOn}</span></> : "담당자 미정"}</span>
              <Chip size="sm" color={finding.action ? "success" : "danger"}>{finding.action ? "조치 완료" : "조치 필요"}</Chip>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
