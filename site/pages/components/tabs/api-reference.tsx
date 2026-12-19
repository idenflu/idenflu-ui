import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="tabs-api"
      numbered={false}
      title="Tabs API"
      description={"각 탭의 값과 패널 내용을 items에 전달합니다. 닫을 수 있는 탭을 제거할 때는 호출부에서 목록을 갱신합니다."}
    >
      <ReferenceTable
        label="Tabs 속성"
        contracts="Tabs"
        rows={[
          ["items", "필수", "탭과 패널을 구성합니다."],
          ["label", "필수", "탭 목록의 접근 가능한 이름입니다."],
          ["value", "undefined", "외부에서 제어할 때 현재 선택된 탭의 값입니다."],
          ["defaultValue", "첫 번째 활성 탭 값 또는 빈 문자열", "내부 상태를 사용할 때의 초기 선택값입니다."],
          ["onValueChange", "undefined", "선택이 바뀌면 새 탭의 value를 전달합니다."],
          ["onClose", "undefined", "closable 탭을 닫으면 그 탭의 value를 전달합니다. 호출부에서 items에서 제거합니다."],
          ["orientation", "horizontal", "탭 목록의 방향을 정합니다. 가로 탭은 왼쪽·오른쪽, 세로 탭은 위·아래 방향키로 이동합니다."],
          ["size", "md", "탭 버튼의 높이를 sm·md·lg로 정합니다."],
          ["ref", "undefined", "탭 목록과 패널을 감싼 루트 div를 가리킵니다."],
          ["className", "undefined", "루트에 추가할 클래스입니다."],
        ]}
      />
      <ReferenceTable
        label="TabOption 속성"
        contracts="TabOption"
        rows={[
          ["value", "필수", "탭 선택과 닫기 요청에 사용하는 고유한 값입니다."],
          ["label / content", "필수", "탭 버튼의 이름과 선택 시 표시할 패널 내용입니다."],
          ["disabled", "false", "탭을 비활성화하고 키보드 탐색에서 건너뜁니다."],
          ["closable", "false", "Tabs의 onClose와 함께 사용해 탭 닫기 버튼과 Delete 키를 활성화합니다."],
          ["closeLabel", "탭 레이블 + 탭 닫기 또는 탭 닫기", "닫기 버튼의 접근 가능한 이름을 지정합니다."],
        ]}
      />
    </Section>
  );
}
