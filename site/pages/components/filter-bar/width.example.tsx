import * as React from "react";
import { Button, FilterBar, Select, TextField } from "@idenflu/idf-ui-react";

export function WidthExample() {
  const [narrow, setNarrow] = React.useState(false);
  const [result, setResult] = React.useState("");
  return (
    <>
      <style>{`
        .projectKeyword { flex: 3 1 22rem; }
        .projectState { flex: 1 1 10rem; }
        .projectNarrow { max-width: 320px; }
      `}</style>
      <Button variant="outline" size="sm" aria-pressed={narrow}
        onClick={() => setNarrow(!narrow)}>320px로 보기</Button>
      <FilterBar label="너비 비교 조회" className={narrow ? "projectNarrow" : undefined}
        classNames={{ fields: "project-filter-fields", actions: "project-filter-actions" }}
        onSubmit={(event) => {
          const values = new FormData(event.currentTarget);
          setResult([values.get("keyword"), values.get("state")].filter(Boolean).join(" · "));
        }}
        actions={<Button type="submit">조회</Button>}
      >
        <TextField className="projectKeyword" name="keyword" label="검색어" type="search" />
        <Select className="projectState" name="state" label="상태" defaultValue="전체"
          options={["전체", "진행 중", "완료"].map((label) => ({ label, value: label }))} />
      </FilterBar>
      <output>{result && "조회 조건 · " + result}</output>
    </>
  );
}
