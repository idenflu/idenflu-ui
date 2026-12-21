import * as React from "react";
import {
  Button, DateRangePicker, FilterBar, MultiSelect, Select, TextField,
  type DateRangeValue, type FilterBarFilter,
} from "@idenflu/idf-ui-react";

const options = (labels: string[]) => labels.map((label) => ({ label, value: label }));
const initial = {
  name: "", team: "전체", states: [] as string[], owner: "",
  dates: [null, null] as DateRangeValue,
};

export function ManyFieldsExample() {
  const [fields, setFields] = React.useState(initial);
  const [filters, setFilters] = React.useState<FilterBarFilter[]>([]);
  function submit() {
    const [start, end] = fields.dates;
    setFilters([
      { id: "name", label: "프로젝트", value: fields.name },
      { id: "team", label: "팀", value: fields.team },
      { id: "states", label: "상태", value: fields.states.join(", ") },
      { id: "owner", label: "담당자", value: fields.owner },
      { id: "start", label: "시작일", value: start ?? "" },
      { id: "end", label: "종료일", value: end ?? "" },
    ].filter((filter) => filter.value));
  }
  return (
    <>
      <style>{`
        .projectFilters { max-width: 60rem; color: var(--text); background: var(--canvas); }
        .projectDates { flex-basis: 22rem; }
      `}</style>
      <FilterBar className="projectFilters" label="프로젝트 상세 조회" onSubmit={submit}
        filters={filters} filtersLabel="적용된 조건"
        actions={<>
          <Button variant="outline" onClick={() => {
            setFields(initial);
            setFilters([]);
          }}>초기화</Button>
          <Button type="submit">조회</Button>
        </>}
      >
        <TextField label="프로젝트명" type="search" value={fields.name}
          onChange={(e) => setFields({ ...fields, name: e.target.value })} />
        <Select label="담당 팀" options={options(["전체", "디자인", "개발"])}
          value={fields.team} onValueChange={(team) => setFields({ ...fields, team })} />
        <MultiSelect label="상태" options={options(["준비 중", "진행 중", "완료"])}
          value={fields.states} onValueChange={(states) => setFields({ ...fields, states })} />
        <TextField label="담당자" value={fields.owner}
          onChange={(e) => setFields({ ...fields, owner: e.target.value })} />
        <DateRangePicker label="기간" className="projectDates" value={fields.dates}
          onValueChange={(dates) => setFields({ ...fields, dates })} />
      </FilterBar>
    </>
  );
}
