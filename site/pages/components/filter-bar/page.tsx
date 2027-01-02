import * as React from "react";
import {
  Button,
  FilterBar,
  Select,
  TextField,
  type FilterBarFilter,
} from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { APIReference, KeyboardReference } from "./api-reference";
import { FilterBarPlaygroundDemos } from "./playground-demo";
import { ProjectFilterDemos } from "./project-filter-demos";
import { LiveFilterDemo } from "./live-demo";
import { teamOptions } from "./sample-data";
import { SubmitFilterDemo } from "./submit-demo";

const sampleFilters: FilterBarFilter[] = [
  { id: "scope", label: "조회 범위", value: "내가 참여한 프로젝트", removable: false },
  {
    id: "keyword",
    label: "검색어",
    value: "2026년 하반기 고객 경험 개선과 파트너 포털 통합 검토",
  },
  { id: "team", label: "담당 팀", value: "플랫폼 개발" },
  { id: "status:active", label: "상태", value: "진행 중" },
  { id: "status:review", label: "상태", value: "검토 중" },
  { id: "period", label: "기간", value: "2026-07-01 ~ 2026-12-31" },
];

const narrowStyle = `.narrowProjectBar {
  max-width: 320px;
  padding: var(--ids-space-03);
  border: 1px solid var(--ids-border);
  border-radius: var(--ids-control-radius);
}`;

function NarrowFilterDemo() {
  const [filters, setFilters] = React.useState(sampleFilters);
  const [searches, setSearches] = React.useState(0);
  return (
    <Section
      id="filter-bar-narrow"
      title="좁은 영역과 긴 조건"
      description="320px 너비에서 필드는 한 줄씩 놓이고, 작업은 필드 아래 줄 끝에 함께 놓입니다. 긴 조건은 칩 안에서 줄바꿈합니다. X 버튼으로 조건을 해제하면 포커스가 옆 조건으로 이동합니다."
    >
      <ExampleFrame language="tsx" label="고정 조건과 긴 조건을 표시하는 FilterBar 코드" code={narrowUsage}>
        <style>{narrowStyle}</style>
        <FilterBar
          className="narrowProjectBar"
          label="좁은 영역 프로젝트 검색"
          onSubmit={() => setSearches((count) => count + 1)}
          filters={filters}
          filtersLabel="적용된 조건"
          onFilterRemove={(filter) =>
            setFilters((current) => current.filter((item) => item.id !== filter.id))
          }
          actions={
            <>
              <Button variant="outline" color="secondary" onClick={() => setFilters(sampleFilters)}>
                예시 조건 복원
              </Button>
              <Button type="submit">검색</Button>
            </>
          }
        >
          <TextField
            label="프로젝트명"
            type="search"
            defaultValue="2026년 하반기 고객 경험 개선과 파트너 포털 통합 검토"
          />
          <Select label="담당 팀" defaultValue="platform" options={teamOptions} />
        </FilterBar>
        <p className="component-helper" role="status">
          검색 {searches}회 · 적용된 조건 {filters.length}개. 조회 범위는
          removable이 false여서 해제할 수 없습니다.
        </p>
      </ExampleFrame>
    </Section>
  );
}

const narrowUsage = `<>
  <style>{\`${narrowStyle}\`}</style>
  <FilterBar
    className="narrowProjectBar"
    label="좁은 영역 프로젝트 검색"
    onSubmit={search}
    filters={[
      { id: 'scope', label: '조회 범위', value: '내가 참여한 프로젝트', removable: false },
      { id: 'keyword', label: '검색어', value: '2026년 하반기 고객 경험 개선과 파트너 포털 통합 검토' },
      { id: 'status:active', label: '상태', value: '진행 중' },
    ]}
    filtersLabel="적용된 조건"
    onFilterRemove={filter => removeCondition(filter.id)}
    actions={<Button type="submit">검색</Button>}
  >
    <TextField label="프로젝트명" type="search" value={keyword} onChange={changeKeyword} />
  </FilterBar>
</>`;

export function FilterBarPage() {
  return (
    <>
      <SubmitFilterDemo />
      <Section
        id="filter-bar-usage-guide"
        numbered={false}
        title="사용 기준"
        description="목록 위에서 검색 조건을 입력하고, 결과에 적용된 조건을 확인하거나 해제할 때 FilterBar를 사용합니다."
      >
        <ul>
          <li>
            조회 버튼으로 결과를 가져오는 화면은 편집 중인 필드 값과 마지막으로
            조회한 조건을 따로 둡니다. filters에는 조회에 성공한 조건만
            전달하고, 조회 중에는 제출 버튼을 비활성화하거나 loading으로
            표시해 중복 조회를 막습니다. 편집한 조건이 조회 결과와 다르면
            아직 적용되지 않았다고 안내합니다. 조회 중에는 요청한 조건과 비교해
            그사이 바뀐 값이 있을 때만 안내합니다.
          </li>
          <li>
            값을 바꿀 때마다 결과가 바뀌는 화면은 onSubmit을 생략하고 필드
            값을 그대로 filters로 전달합니다. 검색 버튼과 미적용 안내는 생략합니다.
          </li>
          <li>
            조건 해제 뒤 다시 조회할지, 필드 값도 함께 지울지는 화면이
            정합니다. 첫 예제는 해제한 조건을 뺀 적용 조건으로 다시 조회하고,
            필드가 해제한 값을 그대로 보이고 있을 때만 필드도 비웁니다.
            여러 조건을 연달아 해제하면 직전 요청에서 해당 조건을 하나씩 빼고
            마지막 요청의 결과만 반영합니다.
          </li>
          <li>
            첫 예제에서 상태 필드의 ×는 편집 중인 선택만 지우고, 적용된 조건의
            ×는 그 조건을 빼고 다시 조회합니다. 필드만 지웠다면 검색을 눌러야
            결과가 바뀝니다.
          </li>
          <li>
            초기화의 기본값과 조회 여부도 화면이 정합니다. 첫 예제는 기본
            조건으로 한 번만 조회하고 이미 기본 조건이면 조회하지 않습니다.{" "}
            <a href="#/patterns/layout">업무 화면 예제</a>의 프로젝트 목록은
            결과를 비우고 다음 검색을 기다립니다.
          </li>
          <li>
            Drawer 등에서 조건을 편집하면 필드 없이 filters로 결과에 적용된
            조건만 표시할 수 있습니다. 마지막 칩을 해제해도 편집을 이어갈 수
            있도록 actions에 조건 설정 버튼을 둡니다.
          </li>
          <li>
            간단한 검색은 필드를 FilterBar에 바로 넣어 자동 줄바꿈을 사용합니다.
            짧은 상태와 긴 기간처럼 필드마다 너비가 다르거나 줄마다 시작 위치를 맞춰야 하면 필드를{" "}
            <a href="#/components/grid?section=grid-container-columns-title">
              Grid 컨테이너
            </a>
            로 묶습니다. 필드 영역에 Grid 컨테이너가 하나만 있으면 한 줄을 모두
            사용하고 조회·초기화 버튼은 다음 줄에 놓입니다.
          </li>
          <li>
            자주 쓰지 않는 조건은 details에 전달해 접어 둡니다. 접힌 조건도
            조회에 포함되므로 filters에 표시해 사용자가 확인하고 해제할 수 있게
            합니다. onSubmit에서 앱이 직접 검증한 오류가 상세 조건에 있으면
            detailsOpen으로 영역을 엽니다.
          </li>
          <li>
            표의 열 필터는 DataGrid의 filters로 관리하고, 화면 전체의 검색
            조건에만 FilterBar를 사용합니다. 테두리와 배경이 필요하면
            className으로 지정합니다.
          </li>
          <li>조회 버튼과 적용한 조건을 함께 쓰는 목록은 <a className="foundation-token-link" href="#/patterns/project-list">조회와 목록</a>에서 확인합니다.</li>
        </ul>
      </Section>
      <FilterBarPlaygroundDemos />
      <LiveFilterDemo />
      <NarrowFilterDemo />
      <ProjectFilterDemos />
      <APIReference />
      <KeyboardReference />
    </>
  );
}
