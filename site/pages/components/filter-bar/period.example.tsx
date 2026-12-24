import * as React from "react";
import { Button, DateRangePicker, FilterBar, TextField, type DateRangeValue } from "@idenflu/idf-ui-react";

function period([start, end]: DateRangeValue) {
  if (start && end) return start + " ~ " + end;
  if (start) return start + "부터";
  return end ? end + "까지" : "";
}

export function PeriodExample() {
  const [range, setRange] = React.useState<DateRangeValue>(["2026-07-01", "2026-12-31"]);
  const [owner, setOwner] = React.useState("김민수");
  const [applied, setApplied] = React.useState({ period: "", owner: "" });
  const filters = [
    { id: "period", label: "기간", value: applied.period },
    { id: "owner", label: "담당자", value: applied.owner },
  ].filter((filter) => filter.value);

  return (
    <>
      <style>{".projectPeriod { flex-basis: 22rem; }"}</style>
      <FilterBar
        classNames={{ fields: "project-filter-fields", actions: "project-filter-actions" }}
        label="기간별 프로젝트 조회"
        filtersLabel="적용된 조건"
        filters={filters}
        onSubmit={() => setApplied({ period: period(range), owner })}
        onFilterRemove={({ id }) => {
          setApplied({ ...applied, [id]: "" });
          if (id === "period") setRange([null, null]);
          else setOwner("");
        }}
        actions={<Button type="submit">조회</Button>}
      >
        <DateRangePicker
          className="projectPeriod" label="기간" startLabel="시작일" endLabel="종료일"
          value={range} onValueChange={setRange}
        />
        <TextField label="담당자" value={owner} onChange={(e) => setOwner(e.target.value)} />
      </FilterBar>
    </>
  );
}
