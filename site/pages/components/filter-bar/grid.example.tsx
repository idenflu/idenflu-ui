import * as React from "react";
import { Button, DateRangePicker, FilterBar, Grid, Select, TextField } from "@idenflu/idf-ui-react";

const options = (labels: string[]) => labels.map((label) => ({ label, value: label }));

export function GridExample() {
  // A new key returns the uncontrolled fields to their first values.
  const [round, setRound] = React.useState(0);
  const [result, setResult] = React.useState("");
  return (
    <>
      <FilterBar label="12열 프로젝트 조회"
        onSubmit={(event) => {
          const values = new FormData(event.currentTarget);
          setResult(["name", "state", "team", "period-start", "period-end"].map((name) => values.get(name)).filter(Boolean).join(" · "));
        }}
        actions={<>
          <Button variant="outline" color="secondary" onClick={() => {
            setRound(round + 1);
            setResult("");
          }}>초기화</Button>
          <Button type="submit">조회</Button>
        </>}
      >
        <Grid container columns={12} gap="space-03" key={round}>
          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <TextField name="name" label="프로젝트명" type="search" />
          </Grid>
          <Grid size={{ xs: 12, md: 3, lg: 2 }}>
            <Select name="state" label="상태" defaultValue="전체" options={options(["전체", "진행 중", "완료"])} />
          </Grid>
          <Grid size={{ xs: 12, md: 3, lg: 2 }}>
            <Select name="team" label="담당 팀" defaultValue="전체" options={options(["전체", "디자인", "개발"])} />
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <DateRangePicker name="period" label="조회 기간" />
          </Grid>
        </Grid>
      </FilterBar>
      <output>{result && "조회 조건 · " + result}</output>
    </>
  );
}
