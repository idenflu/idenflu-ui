import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="spinner-api"
      numbered={false}
      title="Spinner API"
      description={"Spinner는 status 역할로 로딩 상태를 표현합니다."}
    >
      <ReferenceTable
        label="Spinner 속성"
        contracts="Spinner"
        rows={[
          ["label", "로딩 중", "현재 처리 중인 작업의 접근 가능한 이름을 지정합니다."],
          ["variant", "ring", "ring·dual·dots·bars 중 모양입니다."],
          ["size", "md", "sm·md·lg 크기입니다."],
          ["color", "primary", "primary·neutral·inverse 색입니다. inverse는 진한 배경 위에서 씁니다."],
          ["speed", "1200", "한 주기의 시간(ms)입니다. 0 이하나 숫자가 아닌 값은 기본값을 씁니다."],
          ["ref", "undefined", "status 역할의 span을 가리킵니다."],
        ]}
      />
    </Section>
  );
}
