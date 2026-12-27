import { Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";

type Rows = readonly (readonly string[])[];

const queryRows: Rows = [
  ["시작", "적용한 조건을 새 조건으로 바꾸고 이전 결과는 남깁니다. 다른 항목의 상세를 열면 이전 상세를 비웁니다.", "조건을 계속 입력할 수 있습니다.", "‘조회 중’을 한 번 알립니다.", "누른 곳에 둡니다."],
  ["진행", "이전 결과의 건수에는 이전 조회임을 표시합니다.", "새 조건으로 조회하면 이전 요청을 취소합니다.", "반복해서 알리지 않습니다.", "사용자가 옮긴 곳을 유지합니다."],
  ["성공", "새 결과로 바꿉니다.", "결과의 모든 조작을 사용합니다.", "표시 건수나 결과 없음을 한 번 알립니다.", "옮기지 않습니다."],
  ["실패", "적용한 조건을 유지하고 오류를 빈 목록과 구분합니다.", "같은 조건으로 다시 시도하거나 다른 조건으로 조회합니다.", "실패를 한 번 알립니다.", "옮기지 않습니다."],
  ["재시도", "입력 중인 값이 아니라 마지막으로 적용한 조건을 보냅니다.", "시작과 같습니다.", "시작과 같습니다.", "사라지는 버튼 대신 결과 영역이나 제목으로 옮깁니다."],
];
const saveRows: Rows = [
  ["시작", "입력과 보낸 값을 유지합니다.", "먼저 입력을 검증하고, 오류가 있으면 요청하지 않습니다.", "‘저장하는 중’을 한 번 알립니다.", "입력 오류가 있으면 첫 오류로, 없으면 저장 버튼에 둡니다."],
  ["진행", "입력을 읽기 전용으로 두어 보낸 값과 화면을 맞춥니다.", "다시 저장하거나 화면을 닫지 못하게 합니다.", "반복해서 알리지 않습니다.", "사용자가 옮긴 곳을 유지합니다."],
  ["성공", "서버가 받은 값을 새 기준으로 삼습니다.", "이어서 수정하거나 목록으로 돌아갑니다.", "저장 결과를 한 번 알립니다.", "화면에 남으면 저장 버튼, 닫히면 열었던 행으로 옮깁니다."],
  ["실패", "입력과 변경 표시를 그대로 둡니다.", "입력을 고치거나 같은 버튼으로 다시 저장합니다.", "실패와 입력이 남아 있음을 바로 알립니다.", "저장 버튼으로 돌아옵니다."],
  ["재시도", "현재 입력을 보냅니다. 버전 충돌이면 최신 값과 비교한 값을 보냅니다.", "진행과 같습니다.", "이전 실패 안내를 지우고 진행을 알립니다.", "저장 버튼에 둡니다."],
];
const deleteRows: Rows = [
  ["시작", "확인 창에 대상의 이름과 건수를 표시합니다.", "취소하거나 삭제합니다.", "창의 제목과 설명을 읽습니다.", "창이 열리면 취소 버튼에 둡니다."],
  ["진행", "대상과 선택을 그대로 둡니다.", "취소, Escape와 중복 삭제를 막습니다.", "‘삭제하고 있습니다’를 한 번 알립니다.", "사용자가 옮긴 곳을 유지합니다."],
  ["성공", "목록과 선택에서 대상을 뺍니다.", "남은 항목으로 이어서 작업합니다.", "결과 문구로 포커스를 옮겨 읽게 합니다.", "삭제 버튼이 비활성화되므로 결과 문구로 옮깁니다."],
  ["실패", "창, 대상과 선택을 유지합니다.", "같은 창에서 다시 시도하거나 취소합니다.", "실패와 대상 건수를 바로 알립니다.", "삭제 버튼 자리의 다시 시도에 둡니다."],
  ["재시도", "같은 대상만 다시 보냅니다.", "진행과 같습니다.", "이전 실패 안내를 지우고 진행을 알립니다.", "다시 시도 버튼에 둡니다."],
];
const differences: Rows = [
  ["실패를 알리는 방법", "조회는 role=\"status\", 저장·삭제는 role=\"alert\"", "조회 실패는 하던 입력을 마친 뒤 확인해도 되지만, 저장이나 삭제의 실패는 성공한 줄 알고 화면을 떠나기 전에 알려야 합니다."],
  ["조회를 다시 시도한 뒤의 포커스", "DataGrid는 표 영역, DataState는 같은 버튼, 상세는 제목", "DataGrid와 상세의 버튼은 오류와 함께 사라지고, DataState의 버튼은 이름만 바뀌고 자리를 지킵니다."],
  ["다시 실패했을 때의 포커스", "DataGrid와 DataState는 재시도 버튼, 상세는 제목", "상세는 제목에서 어느 항목인지 먼저 확인한 뒤 바로 아래의 버튼으로 이동합니다."],
  ["진행 중 중복 요청", "조회는 새 요청으로 교체, 저장·삭제는 무시", "조회는 마지막 조건만 의미가 있지만, 저장과 삭제는 취소해도 서버가 이미 처리했을 수 있습니다."],
  ["삭제 성공 안내", "live 영역 대신 결과 문구에 포커스", "누를 버튼이 비활성화되어 옮길 곳이 필요합니다. live 영역까지 두면 결과를 두 번 읽습니다."],
];
const checklist = [
  "조회·저장·삭제 중 어느 기준을 따르는지 정하고, 다르게 동작하면 이유를 문서에 적었습니다.",
  "실패한 뒤에도 조건, 입력이나 삭제 대상이 남고 같은 화면에서 다시 시도할 수 있습니다.",
  "조회 재시도는 적용한 조건을, 저장 재시도는 현재 입력을, 삭제 재시도는 같은 대상을 보냅니다.",
  "저장과 삭제 버튼을 연달아 누르거나 Enter를 반복해도 요청이 한 번만 갑니다. 버튼의 비활성화만 믿지 않고 처리 중인지도 확인합니다.",
  "조회 A 다음에 B를 요청하면 A의 늦은 성공과 실패가 화면을 바꾸지 않습니다.",
  "한 번의 변화에서 role=\"status\", role=\"alert\", 이름 있는 Spinner 중 하나만 새 내용을 알립니다.",
  "다시 시도나 확인 버튼이 사라져도 포커스가 body로 가지 않습니다. 사용자가 그사이 옮긴 포커스는 가져오지 않습니다.",
  "키보드만으로 실패, 재시도와 성공을 끝까지 확인했습니다.",
];

function Rules({ label, columns, rows }: { label: string; columns: readonly string[]; rows: Rows }) {
  return (
    <TableContainer label={label}>
      <Table size="sm" style={{ minWidth: 720 }}>
        <TableHeader>
          <TableRow>{columns.map((name) => <TableHeaderCell key={name} scope="col">{name}</TableHeaderCell>)}</TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([name, ...cells]) => (
            <TableRow key={name}>
              <TableHeaderCell scope="row">{name}</TableHeaderCell>
              {cells.map((cell, index) => <TableCell key={index}>{cell}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

const stepColumns = ["단계", "남는 데이터", "가능한 조작", "상태 알림", "포커스"];

/** Shared rules for queries, saves and deletes. The examples linked here follow them. */
export function RequestFeedback() {
  return (
    <Section
      id="data-states-request-feedback"
      title="조회·저장·삭제의 진행과 결과"
      description="서버에 요청하는 동작마다 남길 데이터, 가능한 조작, 상태 알림과 포커스를 같은 기준으로 정합니다."
    >
      <h3>조회</h3>
      <p><a href="#/patterns/project-list">조회와 목록</a>, <a href="#/patterns/master-detail">목록과 상세 분할</a>, <a href="#/components/data-grid">DataGrid</a>와 DataState에서 확인합니다.</p>
      <Rules label="조회 단계별 기준" columns={stepColumns} rows={queryRows} />
      <h3>저장</h3>
      <p><a href="#/patterns/save-form">등록과 저장</a>, <a href="#/patterns/project-workflow">조회부터 저장까지</a>에서 확인합니다.</p>
      <Rules label="저장 단계별 기준" columns={stepColumns} rows={saveRows} />
      <h3>삭제</h3>
      <p><a href="#/components/dialog">Dialog</a>의 삭제 확인 예제에서 확인합니다.</p>
      <Rules label="삭제 단계별 기준" columns={stepColumns} rows={deleteRows} />
      <h3>동작별 차이와 이유</h3>
      <Rules label="동작별 차이와 이유" columns={["항목", "동작", "이유"]} rows={differences} />
      <h3>새 컴포넌트 확인 목록</h3>
      <ul className="site-stack">{checklist.map((item) => <li key={item}>{item}</li>)}</ul>
    </Section>
  );
}
