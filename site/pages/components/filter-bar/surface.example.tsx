import * as React from "react";
import { Button, FilterBar, TextField } from "@idenflu/idf-ui-react";

export function SurfaceExample() {
  const [keyword, setKeyword] = React.useState("");
  const [applied, setApplied] = React.useState("");
  return (
    <>
      <style>{`
        .projectSurface {
          border: 1px solid var(--ids-border);
          border-radius: var(--ids-control-radius);
          background: var(--ids-surface);
          color: var(--ids-text);
          padding: var(--ids-space-04);
          --ids-field-border: var(--ids-text-muted);
        }
      `}</style>
      <FilterBar className="projectSurface" label="테두리가 있는 조회"
        classNames={{ fields: "project-filter-fields", actions: "project-filter-actions" }}
        onSubmit={() => setApplied(keyword.trim())}
        filtersLabel="적용된 조건"
        filters={applied ? [{ id: "keyword", label: "검색어", value: applied }] : []}
        actions={<Button type="submit">조회</Button>}
      >
        <TextField label="검색어" type="search" placeholder="프로젝트명 입력"
          value={keyword} onChange={(event) => setKeyword(event.target.value)} />
      </FilterBar>
    </>
  );
}
