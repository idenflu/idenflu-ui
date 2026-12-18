import { ExampleSource } from "../../../components/ExampleSource";
import { Accordion, AccordionItem, Icon } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";

export function AccordionDemos() {
  return (
    <>
      <Section
        title="자주 묻는 질문"
        description="각 항목을 독립적으로 열고 닫아 필요한 정보를 함께 비교할 수 있습니다."
      >
        <Accordion>
          <AccordionItem title="여러 항목을 동시에 열 수 있나요?">
            <p>
              각 항목은 독립적으로 열고 닫을 수 있습니다. 필요한 정보를 함께 펼쳐
              비교해보세요.
            </p>
          </AccordionItem>
          <AccordionItem title="키보드로도 사용할 수 있나요?">
            <p>
              Tab 키로 제목을 선택한 뒤 Enter 또는 Space 키로 펼칠 수 있습니다.
              닫아도 제목에 포커스가 유지됩니다.
            </p>
          </AccordionItem>
          <AccordionItem title="어떤 내용을 넣으면 좋을까요?">
            <p>
              짧은 설명, 사용 안내, 자주 묻는 질문처럼 필요할 때 확인할 내용을
              담습니다. 반드시 읽어야 하는 오류와 핵심 정보는 펼치지 않아도 볼 수
              있게 표시하세요.
            </p>
            <p>
              <a href="#/components/alert">Alert 예시 보기</a>
            </p>
          </AccordionItem>
          <AccordionItem
            title={
              <span className="react-studio-icon-label">
                <Icon name="settings" />
                알림 설정은 어디서 변경하나요?
              </span>
            }
          >
            <p>설정 화면에서 이메일과 활동 알림을 변경할 수 있습니다.</p>
          </AccordionItem>
        </Accordion>
        <ExampleSource id="doc-components-accordion-section-2" code={usage} />
      </Section>
      <APIReference />
    </>
  );
}

export const usage = '<Accordion><AccordionItem title="제목">내용</AccordionItem></Accordion>';
