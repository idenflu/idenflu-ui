import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="typography-api"
      numbered={false}
      title="Typography API"
      description="세 컴포넌트는 id, className, style, lang, aria-* 등 렌더링한 요소의 HTML 속성을 그대로 전달합니다. 바깥 여백은 기본 0이며, 요소 사이 간격은 부모의 gap으로 지정합니다."
    >
      <ReferenceTable
        label="Heading 속성"
        contracts="Heading"
        rows={[
          ["as", "h2", "문서의 제목 단계에 맞는 태그를 지정합니다. 보이는 크기는 바뀌지 않습니다."],
          ["size", "md", "sm은 카드 제목, md는 섹션 제목, lg는 페이지 제목 크기입니다. 굵기는 모두 semibold입니다."],
        ]}
      />
      <ReferenceTable
        label="Text 속성"
        contracts="Text"
        rows={[
          ["as", "span", "문장 안의 글자는 span, 문단은 p, 중요한 내용은 strong, 어조를 강조할 때는 em을 지정합니다."],
          ["weight", "regular, strong이면 semibold", "글자 굵기입니다. 지정한 값은 as보다 우선합니다."],
        ]}
      />
      <ReferenceTable
        label="Caption 속성"
        contracts="Caption"
        rows={[
          ["as", "span", "문장 안의 글자는 span, 문단은 p, 부가 고지는 small을 지정합니다. 글자 크기는 같습니다."],
        ]}
      />
      <ReferenceTable
        label="공통 속성"
        contracts={["Heading", "Text", "Caption"]}
        rows={[
          ["children", "undefined", "표시할 글자나 문장 안에 넣을 요소입니다."],
          ["color", "default, Caption은 secondary", "default는 --ids-text, secondary는 --ids-text-secondary, accent는 --ids-text-accent, danger는 --ids-text-danger 색입니다. 생략해도 부모의 글자색을 이어받지 않습니다. 색만으로 상태를 구분하지 않도록 문구에도 의미를 적습니다."],
          ["align", "undefined", "start, center, end로 글자를 정렬합니다. 생략하면 바깥 요소의 정렬을 이어받습니다."],
          ["truncate", "false", "한 줄로 표시하고 넘치는 글자를 말줄임표로 줄입니다."],
          ["lineClamp", "undefined", "표시할 최대 줄 수를 양의 정수로 지정합니다. truncate와 함께 지정하면 lineClamp를 적용합니다."],
          ["tabularNums", "false", "숫자 폭을 같게 맞춥니다. 금액과 수량을 세로로 비교할 때 사용합니다."],
          ["ref", "undefined", "as로 지정한 요소를 가리킵니다."],
        ]}
      />
    </Section>
  );
}
