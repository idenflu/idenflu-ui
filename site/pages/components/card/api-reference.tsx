import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="card-api"
      numbered={false}
      title="CardTitle API"
      description={"Card는 article을 렌더링하며 ref도 article을 가리킵니다. CardTitle, CardDescription, CardLabel, CardFooter를 배치해 제목과 본문, 하단 내용을 구성합니다. 각 슬롯의 ref는 렌더링한 요소를 가리킵니다."}
    >
      <ReferenceTable
        label="CardTitle 속성"
        contracts="CardTitle"
        rows={[
          ["as", "h3", "카드가 놓인 문서의 제목 계층에 맞는 태그를 지정합니다."],
          ["ref", "undefined", "as로 지정한 제목 요소를 가리킵니다."],
        ]}
      />
    </Section>
  );
}
