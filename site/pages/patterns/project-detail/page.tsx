import * as React from "react";
import { Table, TableBody, TableCell, TableContainer, TableHeader, TableHeaderCell, TableRow } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { ProjectDetailDemo } from "./example";

const presentations = [
  ["Drawer", "목록을 옆에 두고 돌아올 위치를 유지해야 할 때", "필드 몇 개에서 한 화면 분량", "없음. 닫으면 목록 상태가 그대로 남습니다."],
  ["Dialog", "확인하거나 값 몇 개만 바꾸고 바로 돌아올 때", "필드 서너 개 이하", "없음"],
  ["독립 페이지", "목록과 비교할 필요 없이 한 항목에 집중할 때", "여러 구역이나 단계로 나뉘는 많은 입력", "필요. 공유·새로고침·뒤로 가기로 같은 항목을 엽니다."],
];

export function ProjectDetailPattern() {
  return <>
    <Section
      id="project-detail-example"
      title="목록에서 상세를 열고 수정하기"
      description="2페이지에서 프로젝트 이름을 눌러 상세를 열고 수정을 취소하거나 저장해 보세요. 닫으면 열었던 행으로 포커스가 돌아옵니다. 상태 필터를 진행 중으로 두고 상태를 완료로 저장하면 행이 목록에서 빠지고 다음 행으로 포커스가 이동합니다."
    >
      <ProjectDetailDemo />
    </Section>
    <Section
      id="project-detail-usage"
      title="사용 기준"
      description="목록과 비교할 필요, 입력 분량, 독립 URL 필요 여부로 상세 화면의 형태를 정합니다."
    >
      <TableContainer label="상세 화면 선택 기준">
        <Table size="sm">
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">형태</TableHeaderCell>
              <TableHeaderCell scope="col">목록과의 관계</TableHeaderCell>
              <TableHeaderCell scope="col">입력 분량</TableHeaderCell>
              <TableHeaderCell scope="col">독립 URL</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {presentations.map(([name, relation, amount, url]) => (
              <TableRow key={name}>
                <TableHeaderCell scope="row">{name}</TableHeaderCell>
                <TableCell>{relation}</TableCell>
                <TableCell>{amount}</TableCell>
                <TableCell>{url}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <ul>
        <li>저장한 값과 편집 중인 초안을 따로 둡니다. 취소하거나 닫으면 초안만 버리고, 저장에 성공한 뒤에만 해당 ID의 행을 새 값으로 바꿉니다.</li>
        <li>저장에 실패하면 초안을 유지하고 같은 버튼으로 다시 저장하게 합니다. 저장 중에는 닫기와 취소를 막아 결과를 모르는 상태로 화면을 떠나지 않게 합니다. 공통 안내는 <a href="#/patterns/form/states">읽기 전용과 비활성</a>를 따릅니다.</li>
        <li>상세를 닫으면 행 순서가 아니라 프로젝트 ID로 행을 찾아 포커스를 돌려줍니다. 독립 페이지라면 목록의 조건·정렬·페이지를 URL이나 상위 상태에 두고 돌아올 때 같은 ID의 행을 찾습니다.</li>
        <li>저장한 행이 현재 조건에서 빠지면 결과를 상태 문구로 알리고, 그 자리에 온 행이나 남은 행이 없으면 목록 제목으로 포커스를 옮깁니다.</li>
      </ul>
      <h3>관련 패턴</h3>
      <ul>
        <li><a href="#/patterns/project-list">조회와 목록</a>: 조회 조건, 정렬과 페이지 이동을 유지하는 기준입니다.</li>
        <li><a href="#/patterns/master-detail">목록과 상세 분할</a>: 상세를 닫지 않고 여러 항목을 이어서 비교합니다.</li>
        <li><a href="#/patterns/layout">앱 레이아웃</a>: 상세를 독립 탭으로 열고 목록으로 돌아오는 샘플 화면입니다.</li>
        <li>컴포넌트: <a href="#/components/drawer">Drawer</a>, <a href="#/components/dialog">Dialog</a>, <a href="#/components/data-grid">DataGrid</a></li>
      </ul>
    </Section>
  </>;
}
