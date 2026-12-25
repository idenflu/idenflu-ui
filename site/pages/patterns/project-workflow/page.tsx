import { Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { ProjectWorkflowDemo } from "./example";

const storage = [
  ["담당 팀, 상태, 정렬, 페이지, 페이지당 행 수, 상세 ID", "주소의 projects.* 파라미터", "주소를 받은 사람도 같은 목록을 봅니다. 기본값과 같은 값은 적지 않습니다."],
  ["적용한 검색어, 돌아올 행과 스크롤 위치", "이 탭의 방문 기록(history.state)", "새로고침과 뒤로 가기에는 남고, 주소를 복사하거나 접속 기록에 남길 때는 빠집니다."],
  ["표시 열, 열 너비", "localStorage, 사용자 ID별 키", "다른 목록 조건에도 같은 보기를 쓰고 다른 사용자에게는 적용하지 않습니다."],
  ["입력 중인 조건, 저장하지 않은 수정", "화면 상태", "조회하거나 저장할 때까지 결과를 바꾸지 않습니다. 수정 내용이 있으면 이동하기 전에 확인합니다."],
];
const resets = [
  ["조건 초기화", "기본값", "1페이지, 정렬과 행 수 유지", "유지"],
  ["조건과 보기 초기화", "기본값", "정렬 없음, 1페이지, 10건", "처음 열 구성으로 바꿔 저장"],
];
const states = [
  ["목록 조회 실패", "같은 조건으로 다시 시도합니다."],
  ["조회 결과 없음", "조건을 바꾸거나 초기화합니다."],
  ["저장 실패", "입력을 유지하고 저장 버튼을 ‘다시 저장’으로 바꿉니다."],
  ["수정 권한 없음", "값을 읽기 전용으로 보여 주고 요청할 담당자를 안내합니다."],
  ["없는 프로젝트의 주소", "목록으로 돌아가 다시 고르게 합니다."],
  ["저장하지 않은 변경", "계속 수정하거나 변경을 버리고 이동합니다. 뒤로 가기도 같은 확인을 거칩니다."],
];

export function ProjectWorkflowPage() {
  return <>
    <Section
      id="project-workflow-example"
      title="조회, 수정, 재시도와 목록 복귀"
      description="2페이지에서 정렬과 열 너비를 바꾸고 프로젝트를 여세요. ‘다음 응답’을 저장 실패로 바꾼 뒤 수정하고 저장하면 입력을 유지한 채 다시 저장할 수 있습니다. 저장하면 열었던 행으로 돌아옵니다. 상세를 연 채 새로 고치거나 뒤로 가도 같은 목록을 표시합니다."
    >
      <ProjectWorkflowDemo />
    </Section>
    <Section
      id="project-workflow-usage"
      title="사용 기준"
      description="목록에서 한 건을 고치고 같은 자리에서 다음 건을 이어서 처리하는 업무에 사용합니다."
    >
      <ul>
        <li>예제 영역이 720px보다 넓으면 목록과 상세를 나란히 두고, 좁으면 번갈아 표시합니다. 두 배치 모두 주소와 돌아오는 방법이 같습니다.</li>
        <li>조회할 때와 상세를 열 때만 방문 기록을 추가합니다. 정렬과 페이지 이동은 현재 기록을 바꿔 뒤로 가기가 길어지지 않습니다.</li>
        <li>상세를 열고 닫을 때는 목록을 다시 요청하지 않습니다. 조건을 이어서 바꾸면 마지막 요청의 응답만 표시합니다.</li>
        <li>저장한 행은 제자리에서 새 값으로 바꿉니다. 조건에서 벗어난 행도 다음 조회까지 남겨 두고 문구로 알립니다.</li>
        <li>목록만 필요하면 <a href="#/patterns/project-list">조회와 목록</a>을, 상세를 겹쳐 열려면 <a href="#/patterns/project-detail">상세 조회와 수정</a>을 사용합니다.</li>
      </ul>
      <TableContainer label="상태별 다음 행동"><Table size="sm">
        <TableHeader><TableRow><TableHeaderCell scope="col">상태</TableHeaderCell><TableHeaderCell scope="col">다음 행동</TableHeaderCell></TableRow></TableHeader>
        <TableBody>{states.map(([state, action]) => <TableRow key={state}><TableHeaderCell scope="row">{state}</TableHeaderCell><TableCell>{action}</TableCell></TableRow>)}</TableBody>
      </Table></TableContainer>
    </Section>
    <Section
      id="project-workflow-storage"
      title="저장 위치와 적용 순서"
      description="함께 봐야 하는 값만 주소에 적습니다. 검색어처럼 민감할 수 있는 값과 개인 설정은 따로 저장합니다."
    >
      <TableContainer label="상태별 저장 위치"><Table size="sm">
        <TableHeader><TableRow><TableHeaderCell scope="col">상태</TableHeaderCell><TableHeaderCell scope="col">저장 위치</TableHeaderCell><TableHeaderCell scope="col">이유</TableHeaderCell></TableRow></TableHeader>
        <TableBody>{storage.map(([state, place, reason]) => <TableRow key={state}><TableHeaderCell scope="row">{state}</TableHeaderCell><TableCell>{place}</TableCell><TableCell>{reason}</TableCell></TableRow>)}</TableBody>
      </Table></TableContainer>
      <p>화면을 열 때는 아래 순서로 적용하고, 같은 값이 여러 곳에 있으면 뒤에 적용한 값을 사용합니다.</p>
      <ol>
        <li>코드의 기본값</li>
        <li>사용자가 저장한 표시 열과 열 너비</li>
        <li>이름을 붙여 저장한 보기의 조건, 정렬과 열 구성</li>
        <li>주소의 조건, 정렬과 페이지</li>
        <li>이 탭의 방문 기록에 남은 검색어와 스크롤 위치</li>
      </ol>
      <p>이름 있는 보기는 이 예제에 없습니다. 추가할 때는 보기를 고른 순간 navigate에 조건, 정렬과 1페이지를, saveColumns에 열 구성을 한 번씩 전달하세요. 주소에 projects.* 값이 있으면 기본 보기를 자동으로 적용하지 않아야 공유한 목록이 바뀌지 않습니다.</p>
      <TableContainer label="초기화 범위"><Table size="sm">
        <TableHeader><TableRow><TableHeaderCell scope="col">동작</TableHeaderCell><TableHeaderCell scope="col">조회 조건</TableHeaderCell><TableHeaderCell scope="col">정렬과 페이지</TableHeaderCell><TableHeaderCell scope="col">열 구성</TableHeaderCell></TableRow></TableHeader>
        <TableBody>{resets.map(([action, ...cells]) => <TableRow key={action}><TableHeaderCell scope="row">{action}</TableHeaderCell>{cells.map((cell) => <TableCell key={cell}>{cell}</TableCell>)}</TableRow>)}</TableBody>
      </Table></TableContainer>
      <p>모르는 열, 잘못된 값과 범위를 넘은 페이지는 사용할 수 있는 값으로 고칩니다. 브라우저에 저장할 수 없으면 현재 화면에만 적용하고 목록 아래에 알립니다.</p>
    </Section>
    <Section
      id="project-workflow-copy"
      title="앱에 옮기기"
      description="아래 전체 코드 한 파일로 실행할 수 있습니다. 사이트 전용 파일이나 CSS는 필요하지 않습니다."
    >
      <ol>
        <li>React 18 이상과 @idenflu/idf-ui-react를 설치합니다. 다른 패키지는 필요하지 않습니다.</li>
        <li>전체 코드를 src/ProjectWorkflow.tsx에 저장하고 앱에서 <code>{"<ProjectWorkflowDemo />"}</code>를 표시합니다. 이대로 모의 데이터로 동작합니다.</li>
        <li>createMockServer를 지우고 ProjectApi의 list, get, save를 실제 API로 구현합니다. 서버가 정렬, 페이지 분할과 권한 확인을 맡고, 실패하면 오류를 던집니다. 검색어는 접속 기록에 남지 않게 요청 본문으로 보내는 편이 안전합니다.</li>
        <li>api와 현재 사용자 ID를 <code>{"<ProjectWorkflow key={userId} api={api} userId={userId} />"}</code>로 전달하고 ProjectWorkflowDemo를 지웁니다. api는 렌더링할 때마다 새로 만들지 않습니다.</li>
        <li>라우터를 쓰면 readAddress와 writeEntry의 주소 읽기와 쓰기를 라우터의 함수로 바꿉니다. 앱의 다른 화면으로 옮길 때의 이탈 확인도 라우터에 연결합니다.</li>
        <li>teams, statuses와 columns를 업무에 맞게 바꿉니다. 한 화면에 목록이 둘이면 prefix와 entryKey를 다르게 지정합니다.</li>
      </ol>
    </Section>
  </>;
}
