import * as React from "react";
import {
  Box, Button, Caption, FilterBar, Select, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow,
  Tabs, TextField, type FilterBarFilter,
} from "@idenflu/idf-ui-react";
import { FilterClearIcon, SearchIcon } from "@idenflu/idf-ui-react/icons";

type WorkRequest = { id: string; title: string; team: string; requester: string; date: string; status: string };
type Criteria = { keyword: string; team: string };

const requests: WorkRequest[] = [
  { id: "REQ-108", title: "출고 라벨 양식 변경", team: "물류", requester: "정수빈", date: "2026-11-20", status: "접수" },
  { id: "REQ-107", title: "2번 라인 센서 점검", team: "설비", requester: "오하준", date: "2026-11-19", status: "진행 중" },
  { id: "REQ-106", title: "출고 마감 시간 조정", team: "물류", requester: "윤지아", date: "2026-11-19", status: "진행 중" },
  { id: "REQ-105", title: "컨베이어 속도 재설정", team: "설비", requester: "박지훈", date: "2026-11-18", status: "접수" },
  { id: "REQ-104", title: "출고 검수 화면 권한 추가", team: "시스템", requester: "최유진", date: "2026-11-17", status: "완료" },
  { id: "REQ-103", title: "월말 재고 실사 일정", team: "물류", requester: "정수빈", date: "2026-11-16", status: "완료" },
  { id: "REQ-102", title: "비상 정지 스위치 교체", team: "설비", requester: "오하준", date: "2026-11-14", status: "완료" },
  { id: "REQ-101", title: "출고 알림 수신자 변경", team: "시스템", requester: "윤지아", date: "2026-11-13", status: "진행 중" },
];
const teamOptions = [
  { value: "all", label: "전체 부서" },
  ...["물류", "설비", "시스템"].map((team) => ({ value: team, label: team })),
];
const statusTabs = ["전체", "접수", "진행 중", "완료"];
const emptyCriteria: Criteria = { keyword: "", team: "all" };

function search({ keyword, team }: Criteria) {
  const needle = keyword.trim().toLocaleLowerCase();
  return requests.filter((request) =>
    (!needle || `${request.id} ${request.title} ${request.requester}`.toLocaleLowerCase().includes(needle)) &&
    (team === "all" || request.team === team));
}
const filtersOf = ({ keyword, team }: Criteria): FilterBarFilter[] => [
  { id: "keyword", label: "검색어", value: keyword },
  { id: "team", label: "담당 부서", value: team === "all" ? "" : team },
].filter((filter) => filter.value);

function RequestTable({ status, rows }: { status: string; rows: WorkRequest[] }) {
  if (!rows.length) {
    return <p style={{ margin: 0, paddingBlock: "var(--ids-space-08)", textAlign: "center", color: "var(--ids-text-secondary)" }}>
      {status === "전체" ? "조건에 맞는 요청이 없습니다." : `조건에 맞는 ${status} 요청이 없습니다.`}
    </p>;
  }
  return (
    <Table scrollLabel={`${status} 요청 목록`} style={{ minWidth: 600 }}>
      <TableHeader>
        <TableRow>
          <TableHeaderCell scope="col">번호</TableHeaderCell>
          <TableHeaderCell scope="col">요청 내용</TableHeaderCell>
          <TableHeaderCell scope="col">담당 부서</TableHeaderCell>
          <TableHeaderCell scope="col">요청자</TableHeaderCell>
          <TableHeaderCell scope="col">요청일</TableHeaderCell>
          {status === "전체" && <TableHeaderCell scope="col">상태</TableHeaderCell>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((request) => (
          <TableRow key={request.id}>
            <TableCell style={{ whiteSpace: "nowrap" }}>{request.id}</TableCell>
            <TableHeaderCell scope="row">{request.title}</TableHeaderCell>
            <TableCell>{request.team}</TableCell>
            <TableCell>{request.requester}</TableCell>
            <TableCell style={{ whiteSpace: "nowrap" }}>{request.date}</TableCell>
            {status === "전체" && <TableCell style={{ whiteSpace: "nowrap" }}>{request.status}</TableCell>}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function RequestTabsDemo() {
  // Fields edit draft. The tabs read only applied, which lives above them, so
  // switching tabs never changes the search.
  const [draft, setDraft] = React.useState<Criteria>(emptyCriteria);
  const [applied, setApplied] = React.useState<Criteria>(emptyCriteria);
  const [tab, setTab] = React.useState(statusTabs[0]);
  const keywordInput = React.useRef<HTMLInputElement>(null);
  const results = search(applied);
  const rowsOf = (status: string) => results.filter((request) => status === "전체" || request.status === status);

  const removeFilter = ({ id }: FilterBarFilter) => {
    const clear = (criteria: Criteria): Criteria =>
      id === "keyword" ? { ...criteria, keyword: "" } : { ...criteria, team: "all" };
    setDraft(clear);
    setApplied(clear);
  };
  const reset = () => {
    setDraft(emptyCriteria);
    setApplied(emptyCriteria);
    keywordInput.current?.focus();
  };

  return (
    <Box display="grid" gap="var(--ids-space-05)" minWidth={0} color="var(--ids-text)">
      <FilterBar
        label="작업 요청 조회"
        onSubmit={() => setApplied({ ...draft, keyword: draft.keyword.trim() })}
        filters={filtersOf(applied)}
        filtersLabel="적용한 조건"
        onFilterRemove={removeFilter}
        actions={<>
          <Button variant="outline" onClick={reset}><FilterClearIcon />초기화</Button>
          <Button type="submit"><SearchIcon />조회</Button>
        </>}
      >
        <TextField ref={keywordInput} label="검색어" type="search" autoComplete="off" placeholder="번호, 요청 내용, 요청자"
          value={draft.keyword} onChange={(event) => setDraft({ ...draft, keyword: event.target.value })} />
        <Select label="담당 부서" options={teamOptions} value={draft.team}
          onValueChange={(team) => setDraft({ ...draft, team })} />
      </FilterBar>

      <Caption as="p" role="status">{tab} 요청 {rowsOf(tab).length}건</Caption>
      <Tabs label="처리 상태" value={tab} onValueChange={setTab}
        items={statusTabs.map((status) => ({
          value: status,
          label: `${status} ${rowsOf(status).length}`,
          content: <RequestTable status={status} rows={rowsOf(status)} />,
        }))} />
    </Box>
  );
}
