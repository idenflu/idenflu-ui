import * as React from "react";
import {
  Button, DateRangePicker, FilterBar, Grid, Select, TextField,
  type DateRangeValue, type FilterBarFilter,
} from "@idenflu/idf-ui-react";

const states = ["전체", "진행 중", "완료"].map((label) => ({ label, value: label }));
const initial = { name: "", state: "전체", email: "", dates: [null, null] as DateRangeValue };
type Criteria = typeof initial;
const projects = [
  { name: "디자인 시스템 v2", state: "진행 중", email: "minsu@example.com", start: "2026-07-01" },
  { name: "파트너 포털", state: "진행 중", email: "jihoon@example.com", start: "2026-08-03" },
  { name: "결제 흐름 개선", state: "완료", email: "minsu@example.com", start: "2026-03-02" },
];

const search = ({ name, state, email, dates: [start, end] }: Criteria) => projects.filter((project) =>
  project.name.includes(name) &&
  (state === initial.state || project.state === state) &&
  (!email || project.email === email) &&
  (!start || project.start >= start) && (!end || project.start <= end));

const summary = ({ name, state, email, dates }: Criteria): FilterBarFilter[] => [
  { id: "name", label: "프로젝트명", value: name },
  { id: "state", label: "상태", value: state === initial.state ? "" : state },
  { id: "email", label: "담당자 이메일", value: email },
  { id: "dates", label: "시작 기간", value: dates.some(Boolean) ? dates.map((date) => date ?? "").join(" ~ ") : "" },
].filter((filter) => filter.value);

export function DetailsExample() {
  const [fields, setFields] = React.useState(initial);
  const [applied, setApplied] = React.useState(initial);
  const rows = search(applied);
  return (
    <>
      <FilterBar label="기본·상세 조건 조회"
        onSubmit={() => setApplied(fields)}
        filters={summary(applied)} filtersLabel="적용된 조건"
        onFilterRemove={({ id }) => {
          const cleared = { [id]: initial[id as keyof Criteria] };
          setApplied({ ...applied, ...cleared });
          setFields({ ...fields, ...cleared });
        }}
        details={
          <Grid container columns={12} gap="space-03">
            <Grid size={{ xs: 12, md: 5 }}>
              {/* type="email" lets the browser stop a search with an incomplete address. */}
              <TextField label="담당자 이메일" type="email" value={fields.email}
                onChange={(event) => setFields({ ...fields, email: event.target.value })} />
            </Grid>
            <Grid size={{ xs: 12, md: 7 }}>
              <DateRangePicker label="시작 기간" value={fields.dates}
                onValueChange={(dates) => setFields({ ...fields, dates })} />
            </Grid>
          </Grid>
        }
        actions={<>
          <Button variant="outline" color="secondary" onClick={() => {
            setFields(initial);
            setApplied(initial);
          }}>초기화</Button>
          <Button type="submit">조회</Button>
        </>}
      >
        <Grid container columns={12} gap="space-03">
          <Grid size={{ xs: 12, md: 8 }}>
            <TextField label="프로젝트명" type="search" value={fields.name}
              onChange={(event) => setFields({ ...fields, name: event.target.value })} />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Select label="상태" options={states} value={fields.state}
              onValueChange={(state) => setFields({ ...fields, state })} />
          </Grid>
        </Grid>
      </FilterBar>
      <output>결과 {rows.length}건{rows.length > 0 && " · " + rows.map((row) => row.name).join(", ")}</output>
    </>
  );
}
