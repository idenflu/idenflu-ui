import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="box-api"
      numbered={false}
      title="Box API"
      description={"Box가 렌더링하는 HTML 태그에 따라 전달할 수 있는 기본 속성과 ref 타입이 달라집니다."}
    >
      <ReferenceTable
        label="Box 속성"
        contracts="Box"
        rows={[
          ["as", "div", "section이나 main처럼 콘텐츠의 의미에 맞는 HTML 태그를 지정합니다."],
        ]}
      />
    </Section>
  );
}
