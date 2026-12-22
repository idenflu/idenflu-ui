import * as React from "react";
import { Section } from "../../../components/Section";
import { BulkActionsDemo } from "./example";

export function BulkActionsPattern() {
  return <>
    <Section
      id="bulk-actions-example"
      title="여러 행의 상태 변경과 부분 실패 재시도"
      description="행을 고르고 상태 변경을 누르면 처리 대상과 제외 대상을 확인한 뒤 실행합니다. 다음 처리에서 첫 대상 1건 실패를 켜고 세 건을 변경하면 두 건만 바뀌고, 실패한 한 건만 다시 처리할 수 있습니다."
    >
      <BulkActionsDemo />
    </Section>
    <Section
      id="bulk-actions-usage"
      title="사용 기준"
      description="실제로 처리할 대상을 실행 전에 보여 주고, 결과는 항목별로 남깁니다."
    >
      <ul>
        <li>머리글 체크박스는 현재 페이지만 선택합니다. 검색 결과 전체가 필요하면 선택 범위 안내의 검색 결과 전체 선택을 사용합니다. 선택은 프로젝트 ID로 기억하므로 페이지를 옮기거나 검색어를 바꿔도 유지됩니다.</li>
        <li>확인 단계에서 선택 건수, 처리 대상과 이미 같은 상태여서 제외할 항목, 실행할 작업을 함께 보여 줍니다. 다른 페이지나 검색 결과 밖에서 고른 항목도 대상 목록에 표시해 건수가 실제 요청과 같게 합니다. 취소하면 아무 행도 바뀌지 않습니다.</li>
        <li>처리 중에는 실행 버튼을 로딩 상태로 두고 확인 창을 닫을 수 없게 해 같은 요청을 두 번 보내지 않습니다. 서버도 같은 요청의 중복을 막아야 합니다.</li>
        <li>성공한 항목은 바로 반영하고 선택에서 뺍니다. 실패한 항목은 사유와 함께 선택에 남겨 다시 처리할 때 실패한 항목만 보냅니다.</li>
        <li>처리를 마치면 결과 제목으로 포커스를 옮기고, 성공·실패와 남은 선택 건수를 상태 문구로 알립니다.</li>
      </ul>
      <h3>관련 패턴</h3>
      <ul>
        <li><a href="#/patterns/project-list">조회와 목록</a>: 처리할 행을 찾는 조회 조건과 페이지 이동 기준입니다.</li>
        <li><a href="#/patterns/project-detail">상세 조회와 수정</a>: 한 건씩 확인하며 수정해야 할 때 사용합니다.</li>
        <li><a href="#/components/data-grid?section=data-grid-select-all-results-title">DataGrid의 검색 결과 전체 선택</a></li>
        <li>컴포넌트: <a href="#/components/data-grid">DataGrid</a>, <a href="#/components/dialog">Dialog</a>, <a href="#/components/alert">Alert</a></li>
      </ul>
    </Section>
  </>;
}
