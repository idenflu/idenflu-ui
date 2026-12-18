import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="dropdown-menu-api"
      numbered={false}
      title="DropdownMenu API"
      description={"DropdownMenuItem을 배치하고 항목을 구분할 때 DropdownMenuDivider를 사용합니다. 메뉴의 열림 상태는 내부에서 관리합니다."}
    >
      <ReferenceTable
        label="DropdownMenu 속성"
        contracts="DropdownMenu"
        rows={[
          ["trigger", "필수", "클릭·키보드 이벤트와 ref를 전달할 수 있는 버튼 요소를 지정합니다."],
          ["children", "필수", "메뉴 항목과 구분선을 배치합니다."],
          ["label", "undefined", "메뉴의 접근 가능한 이름을 지정합니다."],
          ["onSelect", "필수", "활성 항목을 실행하면 항목의 value를 전달하고 메뉴를 닫습니다."],
          ["align", "start", "트리거를 기준으로 메뉴를 start·center·end에 맞춥니다."],
          ["density", "md", "메뉴 항목 높이를 sm·md·lg로 정합니다."],
        ]}
      />
      <ReferenceTable
        label="DropdownMenuItem 속성"
        contracts="DropdownMenuItem"
        rows={[
          ["value", "필수", "선택 시 onSelect에 전달할 식별자입니다."],
          ["children", "필수", "메뉴 항목의 레이블입니다."],
          ["disabled", "false", "항목 실행을 막고 메뉴의 키보드 탐색 대상에서 제외합니다."],
          ["color", "default", "danger는 삭제처럼 되돌리기 어려운 동작을 위험 색으로 표시합니다."],
          ["icon", "undefined", "항목 앞에 표시할 아이콘입니다."],
        ]}
      />
    </Section>
  );
}
