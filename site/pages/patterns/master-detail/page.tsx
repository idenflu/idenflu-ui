import * as React from "react";
import { Section } from "../../../components/Section";
import { MasterDetailDemo } from "./example";

export function MasterDetailPattern() {
  return <>
    <Section
      id="master-detail-example"
      title="목록 선택과 상세 연동"
      description="목록에서 프로젝트를 고르면 상세를 따로 조회합니다. 다음 상세 응답을 느린 응답으로 두고 두 프로젝트를 연달아 골라 보세요. 늦게 온 이전 응답은 무시합니다. 구분선에 포커스를 두고 왼쪽·오른쪽 화살표로 너비를, Home·End로 최소·최대 너비를, Enter로 처음 너비를 정합니다."
    >
      <MasterDetailDemo />
    </Section>
    <Section
      id="master-detail-usage"
      title="사용 기준"
      description="여러 항목을 연이어 비교할 때 목록과 상세를 한 화면에 둡니다."
    >
      <ul>
        <li><strong>목록과 상세를 함께 두기</strong>: 앞뒤 항목을 대조하거나 여러 건을 차례로 확인할 때 사용합니다. 상세를 닫고 다시 열 필요가 없습니다.</li>
        <li><strong>상세를 별도 화면으로 열기</strong>: 입력이 많거나 한 항목에 집중해야 하면 <a href="#/patterns/project-detail">상세 조회와 수정</a>처럼 Drawer나 독립 페이지를 엽니다.</li>
        <li><strong>좌우 분할</strong>은 넓은 화면에서 목록과 상세를 함께 봅니다. 공개 Splitter로 너비를 조절하고, 구분선은 키보드로도 조절할 수 있습니다.</li>
        <li>영역 너비가 600px 미만이면 <strong>상하 배치</strong>로 전환합니다. 넓어지면 선택한 배치로 돌아갑니다. 두 배치 모두 목록 다음에 상세가 오므로 읽는 순서와 Tab 순서가 같습니다.</li>
        <li>선택은 행 순서가 아니라 프로젝트 ID로 기억합니다. 배치를 바꿔도 선택이 유지되고, 검색으로 선택한 행이 사라지면 상세와 진행 중인 요청을 함께 지웁니다.</li>
        <li>상세의 로딩·오류·재시도는 목록과 따로 표시합니다. 상세 조회에 실패해도 목록에서 다른 항목을 고르거나 현재 항목만 다시 조회할 수 있습니다. 공통 상태 표시는 <a href="#/patterns/data-states">데이터 상태</a>를 따릅니다.</li>
      </ul>
      <h3>관련 패턴</h3>
      <ul>
        <li><a href="#/patterns/project-list">조회와 목록</a>: 목록의 조회 조건과 정렬·페이지를 유지하는 기준입니다.</li>
        <li><a href="#/patterns/project-detail">상세 조회와 수정</a>: 한 항목을 열어 수정한 뒤 목록의 같은 행으로 돌아옵니다.</li>
        <li><a href="#/patterns/layout">앱 레이아웃</a>: 업무 화면 샘플의 마스터-디테일 메뉴에서 같은 흐름을 확인합니다.</li>
        <li>컴포넌트: <a href="#/components/splitter">Splitter</a>, <a href="#/components/list">List</a>, <a href="#/components/segmented">Segmented</a>, <a href="#/components/spinner">Spinner</a></li>
      </ul>
    </Section>
  </>;
}
