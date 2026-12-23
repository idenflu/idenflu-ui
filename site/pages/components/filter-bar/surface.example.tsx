import * as React from "react";
import { Button, FilterBar, TextField } from "@idenflu/idf-ui-react";

export function SurfaceExample() {
  const [keyword, setKeyword] = React.useState("");
  const [applied, setApplied] = React.useState("");
  return (
    <>
      <style>{`
        .projectSurface {
          border: 1px solid var(--border);
          border-radius: var(--control-radius);
          background: var(--surface);
          color: var(--text);
          padding: var(--space-04);
          --field-border: var(--text-muted);
        }
      `}</style>
      <FilterBar className="projectSurface" label="테두리가 있는 조회"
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
