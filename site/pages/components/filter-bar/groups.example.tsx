import * as React from "react";
import { Button, FilterBar, MultiSelect, Switch, type FilterBarFilter } from "@idenflu/idf-ui-react";

const options = ["준비 중", "진행 중", "검토 중", "완료"].map((label) => ({ label, value: label }));
const scope: FilterBarFilter = { id: "scope", label: "조회 범위", value: "내가 참여한 프로젝트", removable: false };

export function GroupsExample() {
  const [grouped, setGrouped] = React.useState(true);
  const [draft, setDraft] = React.useState(["준비 중", "진행 중", "완료"]);
  const [applied, setApplied] = React.useState(draft);
  // The group names the field, not its label, so another field called 상태 stays apart.
  const filters = [
    scope,
    ...applied.map((state) => ({
      id: "state:" + state, label: "상태", value: state, group: grouped ? "project-state" : undefined,
    })),
  ];
  return (
    <>
      <Switch label="같은 항목 묶기" checked={grouped} onChange={(event) => setGrouped(event.target.checked)} />
      <FilterBar label="상태별 프로젝트 조회" filtersLabel="적용된 조건" filters={filters}
        onSubmit={() => setApplied(draft)}
        onFilterRemove={({ id }) => setApplied(applied.filter((state) => "state:" + state !== id))}
        onFiltersClear={applied.length ? () => setApplied([]) : undefined}
        clearFiltersLabel="적용 조건 모두 해제"
        actions={<>
          <Button variant="outline" color="secondary" onClick={() => setDraft([])}>입력 초기화</Button>
          <Button type="submit">조회</Button>
        </>}
      >
        <MultiSelect label="상태" options={options} value={draft} onValueChange={setDraft} />
      </FilterBar>
    </>
  );
}
