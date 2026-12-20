import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="card-api"
      numbered={false}
      title="Card API"
      description={"Card는 article을 렌더링하며 ref도 article을 가리킵니다. CardTitle, CardDescription, CardLabel, CardFooter를 배치해 제목과 본문, 하단 내용을 구성합니다. 각 슬롯의 ref는 렌더링한 요소를 가리킵니다. 각 하위 컴포넌트는 HTML 속성과 className을 받습니다. 루트와 하위 요소는 .idsCard-root, .idsCard-label, .idsCard-title, .idsCard-description, .idsCard-footer로 선택하며, 일반 h3·p에 카드 제목·설명 스타일을 적용하려면 하위 컴포넌트나 해당 클래스를 사용합니다."}
    >
      <ReferenceTable
        label="Card 속성"
        contracts="Card"
        rows={[
          ["variant", "default", "default는 1px 테두리로 영역을 구분합니다. fill은 테두리 없이 라이트에서는 --surface, 다크에서는 --surface-raised 배경을 사용합니다."],
          ["ref", "undefined", "카드 article을 가리킵니다."],
        ]}
      />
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
