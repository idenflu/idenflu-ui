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
          ["children", "undefined", "함께 사용할 버튼을 배치합니다."],
          ["aria-label / aria-labelledby", "undefined", "그룹의 용도를 직접 지정하거나 화면에 보이는 제목의 ID를 연결합니다."],
          ["ref", "undefined", "그룹 div를 가리킵니다."],
          ["size", "undefined", "sm·md·lg를 지정하면 그룹 안 버튼의 크기를 한 번에 맞춥니다."],
        ]}
      />
    </Section>
  );
}
