import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="stepper-api"
      numbered={false}
      title="Stepper API"
      description={"Stepper는 과정의 현재 단계를 표시합니다. 단계 전환 버튼과 상태는 호출부에서 관리합니다."}
    >
      <ReferenceTable
        label="Stepper 속성"
        contracts="Stepper"
        rows={[
          ["steps", "필수", "순서대로 표시할 단계 이름 또는 콘텐츠입니다."],
          ["currentStep", "필수", "현재 단계의 0부터 시작하는 인덱스입니다. 현재 항목에 aria-current=\"step\"을 적용하고, 그보다 앞선 단계에는 보조 기술이 읽을 완료 문구를 덧붙입니다."],
          ["ref", "undefined", "단계 목록 ol을 가리킵니다."],
        ]}
      />
    </Section>
  );
}
