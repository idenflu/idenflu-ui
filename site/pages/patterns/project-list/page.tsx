import * as React from "react";
import { Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { ProjectListDemo } from "./example";

const stateRules = [
  ["새 조회", "필드의 조건을 적용 조건으로 바꿉니다.", "1페이지로 이동", "유지"],
  ["입력만 변경", "적용 조건과 결과를 그대로 둡니다.", "유지", "유지"],
  ["정렬", "적용 조건을 유지합니다.", "1페이지로 이동", "변경"],
  ["페이지 이동", "적용 조건을 유지합니다.", "변경", "유지"],
  ["초기화", "필드와 적용 조건을 모두 기본값으로 되돌리고 검색어에 포커스를 둡니다.", "1페이지로 이동", "유지"],
];

const exampleGuide = "담당 팀에서 플랫폼 개발을 조회한 뒤 2페이지에서 검색어를 고쳐 보세요. 다시 조회할 때까지 결과와 적용한 조건은 유지됩니다. 접어 둔 예제 설정에서 다음 응답을 바꾸면 느린 조회나 실패도 재현할 수 있습니다.";
const narrowQuery = "(max-width: 600px)";

// matchMedia is missing in Node and in server rendering, where the wide layout is used.
function watchNarrow(onChange: () => void) {
  if (typeof matchMedia !== "function") return () => {};
  const media = matchMedia(narrowQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
const readNarrow = () => typeof matchMedia === "function" && matchMedia(narrowQuery).matches;

export function ProjectListPattern() {
  // On a narrow screen the guide folds into the example settings, so the first row is visible on opening.
  const narrow = React.useSyncExternalStore(watchNarrow, readNarrow, () => false);
  return <>
    <Section
      id="project-list-example"
      title="조회 조건과 결과 목록"
      description={narrow ? undefined : exampleGuide}
    >
      <ProjectListDemo guide={narrow ? exampleGuide : undefined} />
    </Section>
    <Section
      id="project-list-usage"
      title="사용 기준"
      description="입력 중인 조건과 결과에 적용한 조건을 따로 저장하고, 목록 상태가 바뀌는 시점을 정합니다."
    >
      <ul>
        <li>조건이 여러 개이거나 조회 비용이 크면 <strong>조회 버튼</strong>을 둡니다. 입력을 마친 뒤 Enter나 조회로 요청하고, 마지막으로 요청한 조건을 표시합니다.</li>
        <li>결과 제목 옆에는 <strong>실제로 적용한 조건</strong>과 정렬, 페이지를 한 줄로 요약합니다. 입력한 조건이 적용한 조건과 다를 때만 아직 적용하지 않았다고 알리고, 이 안내는 접는 영역에 넣지 않습니다.</li>
        <li>이미 받은 목록에서 검색어로 항목을 좁힐 때는 <strong>입력 즉시 조회</strong>가 편리합니다. 서버에 요청한다면 입력이 멈춘 뒤 요청하고 마지막 요청의 응답만 화면에 반영합니다.</li>
        <li>여러 건의 상태를 비교하는 목록은 <strong>표</strong>를 유지하고 이름과 ID, 상태를 앞의 두 열에 둡니다. 목록이 놓인 영역이 560px보다 좁으면 두 열이 첫 화면에 들어오게 너비를 줄이고 나머지 열은 가로로 스크롤해 확인합니다. 화면 폭이 아니라 표의 실제 폭을 기준으로 해 좁은 분할 패널에도 같게 적용합니다. 사용자가 조절한 열 너비는 바꾸지 않습니다.</li>
        <li>한 건의 담당자·진행률·마감일처럼 <strong>여러 항목을 함께 확인</strong>해야 하면 DataGrid의 <a href="#/components/data-grid">cardBreakpoint</a>로 카드를 사용합니다. 카드는 한 화면에 보이는 건수가 줄어 여러 건을 훑는 화면에는 맞지 않습니다.</li>
        <li>행을 구분할 때는 프로젝트 ID를 사용합니다. 정렬하거나 새로 조회하면 행 순서가 바뀔 수 있습니다.</li>
        <li>조회 실패는 빈 목록과 구분하고 같은 조건으로 다시 시도하게 합니다. 다시 시도하면 표가 포커스를 이어 받고, 제목의 항목 수는 이전 조회의 결과임을 표시합니다. 공통 상태 표시는 <a href="#/patterns/data-states">데이터 상태</a>를 따릅니다.</li>
        <li>새로 조회하면 이전 요청을 취소하고, 이미 오고 있던 응답은 늦게 와도 무시합니다. 예제의 <code>useLatestRequest</code>가 이 순서를 관리합니다. 복사 코드에도 포함되며, 사용할 화면은 <a href="#/patterns/data-states?section=data-state-latest-request-title">겹친 조회와 늦은 응답</a>에서 확인합니다.</li>
        <li><strong>등록된 자료가 없는 상태</strong>와 <strong>조건에 맞는 결과가 없는 상태</strong>를 구분합니다. 서버가 조건을 적용한 목록은 두 상태 모두 행이 없으므로, 조건과 관계없는 전체 건수를 함께 받아 DataGrid의 <code>externalConditions</code>에 전달합니다. 표 밖에 빈 화면을 따로 만들지 않습니다.</li>
        <li>결과 없음 안내의 <strong>조건 초기화</strong>는 조회 영역의 초기화와 같은 동작으로, 검색어·담당 팀·마감일을 모두 기본값으로 되돌리고 한 번 조회합니다. 정렬과 표시 건수는 유지합니다. 표 안에 검색이나 열 필터를 함께 두면 그 조건도 지웁니다.</li>
      </ul>
      <TableContainer label="목록 동작별 상태 변화">
        <Table size="sm">
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">동작</TableHeaderCell>
              <TableHeaderCell scope="col">조건</TableHeaderCell>
              <TableHeaderCell scope="col">페이지</TableHeaderCell>
              <TableHeaderCell scope="col">정렬</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stateRules.map(([action, criteria, page, sort]) => (
              <TableRow key={action}>
                <TableHeaderCell scope="row">{action}</TableHeaderCell>
                <TableCell>{criteria}</TableCell>
                <TableCell>{page}</TableCell>
                <TableCell>{sort}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <h3>관련 패턴</h3>
      <ul>
        <li><a href="#/patterns/project-detail">상세 조회와 수정</a>: 목록에서 한 건을 열어 수정하고 같은 행으로 돌아옵니다.</li>
        <li><a href="#/patterns/master-detail">목록과 상세 분할</a>: 여러 항목을 연이어 비교할 때 목록 옆에 상세를 둡니다.</li>
        <li><a href="#/patterns/bulk-actions">일괄 처리</a>: 조회한 결과에서 여러 행을 골라 한 번에 처리합니다.</li>
        <li>컴포넌트: <a href="#/components/filter-bar">FilterBar</a>, <a href="#/components/data-grid">DataGrid</a>, <a href="#/components/date-picker">DateRangePicker</a></li>
      </ul>
    </Section>
  </>;
}
