import * as React from "react";
import { Alert, Button, FilterBar, TextField } from "@idenflu/idf-ui-react";

const projects = ["디자인 시스템 v2", "모바일 앱 온보딩", "모바일 결제 개선"];

export function FailureExample() {
  const [draft, setDraft] = React.useState("모바일");
  const [applied, setApplied] = React.useState("디자인");
  const [failed, setFailed] = React.useState<string | null>(null);
  const field = React.useRef<HTMLInputElement>(null);
  const rows = projects.filter((name) => name.includes(applied));

  function succeed(query: string) {
    setApplied(query);
    setFailed(null);
  }

  return (
    <>
      <FilterBar label="조회 실패와 복구" onSubmit={() => succeed(draft)}
        filtersLabel="적용된 조건"
        filters={applied ? [{ id: "keyword", label: "검색어", value: applied }] : []}
        actions={<>
          <Button variant="outline" onClick={() => setFailed(draft)}>실패 재현</Button>
          <Button type="submit">조회</Button>
        </>}
      >
        <TextField label="검색어" ref={field} value={draft}
          onChange={(e) => setDraft(e.target.value)} />
      </FilterBar>
      {failed !== null && (
        <Alert role="alert" severity="danger">
          ‘{failed || "전체"}’ 조회에 실패했습니다. 이전 결과를 표시합니다.
          <Button size="sm" variant="outline" onClick={() => {
            succeed(failed);
            field.current?.focus();
          }}>다시 시도</Button>
        </Alert>
      )}
      <output>검색 결과 {rows.length}건 · {rows.join(", ") || "결과 없음"}</output>
    </>
  );
}
