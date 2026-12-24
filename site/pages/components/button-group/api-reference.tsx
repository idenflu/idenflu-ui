import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="button-group-api"
      numbered={false}
      title="ButtonGroup API"
      description={"ButtonGroup은 버튼을 group 역할로 묶습니다. 각 버튼의 클릭과 비활성 상태는 개별 Button에서 관리합니다."}
    >
      <ReferenceTable
        label="ButtonGroup 속성"
        contracts="ButtonGroup"
        rows={[
          ["children", "undefined", "함께 사용할 Button과 IconButton을 배치합니다. Tooltip, DropdownMenu, Popover로 감싼 버튼도 같은 모양으로 묶습니다."],
          ["aria-label / aria-labelledby", "undefined", "그룹의 용도를 직접 지정하거나 화면에 보이는 제목의 ID를 연결합니다."],
          ["ref", "undefined", "그룹 div를 가리킵니다."],
          ["size", "undefined", "sm·md·lg를 지정하면 그룹 안 버튼의 크기를 한 번에 맞춥니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="button-group-keyboard"
      numbered={false}
      title="키보드"
      description="ButtonGroup은 버튼을 group 역할로 묶기만 하고 키보드 동작을 추가하지 않습니다. 방향키 탐색은 제공하지 않습니다."
    >
      <ReferenceTable
        label="ButtonGroup 키보드"
        rows={[
          ["Tab / Shift+Tab", "버튼", "이동", "그룹 안의 다음·이전 버튼으로 이동합니다. 비활성 버튼은 건너뜁니다."],
          ["Enter / Space", "버튼", "실행", "포커스한 버튼의 onClick을 실행합니다."],
        ]}
      />
    </Section>
  );
}
