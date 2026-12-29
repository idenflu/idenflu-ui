import * as React from "react";
import {
  Box, Button, DateRangePicker, FilterBar, Grid, MultiSelect, Select, TextField,
  type DateRangeValue, type FilterBarFilter,
} from "@idenflu/idf-ui-react";

const options = (labels: string[]) => labels.map((label) => ({ label, value: label }));
const initial = {
  name: "", team: "전체", states: [] as string[], owner: "",
  dates: [null, null] as DateRangeValue,
};
type Criteria = typeof initial;
const projects = [
  { name: "디자인 시스템 v2", team: "디자인", state: "진행 중", owner: "김민수", start: "2026-07-01" },
  { name: "모바일 앱 온보딩", team: "디자인", state: "준비 중", owner: "이서연", start: "2026-09-15" },
  { name: "파트너 포털", team: "개발", state: "진행 중", owner: "박지훈", start: "2026-08-03" },
  { name: "결제 흐름 개선", team: "개발", state: "완료", owner: "김민수", start: "2026-03-02" },
];

// Only entered conditions are summarized; the default team and empty fields are left out.
function summary({ name, team, states, owner, dates: [start, end] }: Criteria): FilterBarFilter[] {
  return [
    { id: "name", label: "프로젝트명", value: name },
    { id: "team", label: "담당 팀", value: team === initial.team ? "" : team },
    { id: "states", label: "상태", value: states.join(", ") },
    { id: "owner", label: "담당자", value: owner },
    { id: "start", label: "시작일", value: start ?? "" },
    { id: "end", label: "종료일", value: end ?? "" },
  ].filter((filter) => filter.value);
}

function search({ name, team, states, owner, dates: [start, end] }: Criteria) {
  return projects.filter((project) =>
    project.name.includes(name) &&
    (team === initial.team || project.team === team) &&
    (!states.length || states.includes(project.state)) &&
    project.owner.includes(owner) &&
    (!start || project.start >= start) && (!end || project.start <= end));
}

export function ManyFieldsExample() {
  const [fields, setFields] = React.useState(initial);
  const [applied, setApplied] = React.useState<Criteria | null>(null);
  const rows = applied ? search(applied) : [];
  return (
    <>
      {/* Box only gives the bar the theme's text and canvas colors; it adds no layout. */}
      <Box color="var(--ids-text)" backgroundColor="var(--ids-canvas)">
        <FilterBar label="프로젝트 상세 조회"
          classNames={{ fields: "project-filter-fields", actions: "project-filter-actions" }}
          onSubmit={() => setApplied({ ...fields, name: fields.name.trim(), owner: fields.owner.trim() })}
          filters={applied ? summary(applied) : []} filtersLabel="적용된 조건"
          actions={<>
            <Button variant="outline" color="secondary" onClick={() => {
              setFields(initial);
              setApplied(null);
            }}>초기화</Button>
            <Button type="submit">조회</Button>
          </>}
        >
          {/* Grid uses the full line and selects one to three columns by its content width. */}
          <Grid container data-project-filters="" columns={{ xs: 1, sm: 2, md: 3 }} gap="space-03">
            <TextField label="프로젝트명" type="search" value={fields.name}
              onChange={(e) => setFields({ ...fields, name: e.target.value })} />
            <Select label="담당 팀" options={options(["전체", "디자인", "개발"])}
              value={fields.team} onValueChange={(team) => setFields({ ...fields, team })} />
            <Grid style={{ "--ids-text-muted": "var(--ids-text)" } as React.CSSProperties}>
              <MultiSelect label="상태" options={options(["준비 중", "진행 중", "완료"])}
                placeholder="전체 상태" presentation="inline" clearable={fields.states.length > 0}
                value={fields.states} onValueChange={(states) => setFields({ ...fields, states })} />
            </Grid>
            <TextField label="담당자" value={fields.owner}
              onChange={(e) => setFields({ ...fields, owner: e.target.value })} />
            {/* The period takes two cells in two or three columns and one cell in a single column. */}
            <Grid data-project-period="" size={2}>
              <DateRangePicker className="project-period-picker" label="기간" value={fields.dates}
                onValueChange={(dates) => setFields({ ...fields, dates })} />
            </Grid>
          </Grid>
        </FilterBar>
      </Box>
      <output>
        {applied && `결과 ${rows.length}건` + (rows.length ? " · " + rows.map((row) => row.name).join(", ") : "")}
      </output>
    </>
  );
}
