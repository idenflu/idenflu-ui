import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="card-api"
      numbered={false}
      title="CardTitle API"
      description={"Card는 article을 렌더링합니다. CardTitle, CardDescription, CardLabel, CardFooter를 배치해 제목과 본문, 하단 내용을 구성합니다."}
    >
      <ReferenceTable
        label="CardTitle 속성"
        contracts="CardTitle"
        rows={[
          ["as", "h3", "카드가 놓인 문서의 제목 계층에 맞는 태그를 지정합니다."],
        ]}
      />
    </Section>
  );
}
