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
