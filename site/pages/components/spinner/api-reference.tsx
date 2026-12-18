import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="spinner-api"
      numbered={false}
      title="Spinner API"
      description={"Spinner와 NovaSpinner는 status 역할로 로딩 상태를 표현합니다."}
    >
      <ReferenceTable
        label="Spinner / NovaSpinner 속성"
        contracts={["Spinner", "NovaSpinner"]}
        rows={[
          ["label", "로딩 중", "현재 처리 중인 작업의 접근 가능한 이름을 지정합니다."],
        ]}
      />
    </Section>
  );
}
