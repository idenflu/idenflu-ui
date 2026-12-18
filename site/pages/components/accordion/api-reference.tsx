import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <Section
      id="accordion-api"
      numbered={false}
      title="AccordionItem API"
      description={"Accordion 안에 AccordionItem을 배치합니다. 각 항목은 네이티브 details로 열리고 닫힙니다."}
    >
      <ReferenceTable
        label="AccordionItem 속성"
        contracts="AccordionItem"
        rows={[
          ["title", "필수", "항목을 여닫는 제목입니다."],
          ["children", "undefined", "항목을 열었을 때 표시할 내용입니다."],
          ["open", "false", "details의 열린 상태를 지정합니다."],
          ["ref", "undefined", "실제 details 요소를 가리킵니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="accordion-keyboard"
      numbered={false}
      title="키보드"
      description="제목은 네이티브 summary입니다. 별도 키 처리를 추가하지 않고 브라우저 기본 동작을 따릅니다."
    >
      <ReferenceTable
        label="Accordion 키보드"
        rows={[
          ["Tab / Shift+Tab", "제목", "이동", "제목과 열린 항목 안의 링크·버튼 사이를 문서 순서대로 이동합니다. 닫힌 항목의 내용은 건너뜁니다."],
          ["Enter / Space", "제목", "열기·닫기", "항목을 열거나 닫습니다. 포커스는 제목에 남습니다."],
        ]}
      />
    </Section>
  );
}
