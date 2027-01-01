import { ExampleSource } from "../../../components/ExampleSource";
import { Accordion, AccordionItem } from "@idenflu/idf-ui-react";
import { SettingsIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";
import { APIReference, KeyboardReference } from "./api-reference";

export function AccordionDemos() {
  return (
    <>
      <Section
        title="자주 묻는 질문"
        description="각 항목을 독립적으로 열고 닫아 필요한 정보를 함께 비교할 수 있습니다."
      >
        <ExampleSource id="doc-components-accordion-section-2" code={usage}>
          <Accordion className="site-accordion">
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
                <span className="site-icon-label">
                  <SettingsIcon />
                  알림 설정은 어디서 변경하나요?
                </span>
              }
            >
              <p>설정 화면에서 이메일과 활동 알림을 변경할 수 있습니다.</p>
            </AccordionItem>
          </Accordion>
        </ExampleSource>
      </Section>
      <Section
        id="accordion-usage"
        numbered={false}
        title="사용 기준"
        description="필요할 때 펼쳐 보는 보조 정보를 제목 아래에 접어 둡니다."
      >
        <ul className="site-stack">
          <li>자주 묻는 질문, 상세 안내처럼 모두 읽지 않아도 되는 내용에 사용합니다.</li>
          <li>반드시 확인해야 하는 오류와 핵심 정보는 접지 않고 Alert 등으로 바로 표시합니다.</li>
          <li>같은 수준의 내용을 하나씩 전환해 보여 줄 때는 Tabs를 사용합니다.</li>
        </ul>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}

export const usage = `import { Accordion, AccordionItem, Box } from "@idenflu/idf-ui-react";
import { SettingsIcon } from "@idenflu/idf-ui-react/icons";

<Accordion>
  <AccordionItem title="여러 항목을 동시에 열 수 있나요?">
    <p>각 항목은 독립적으로 열고 닫을 수 있습니다.</p>
  </AccordionItem>
  <AccordionItem title="어떤 내용을 넣으면 좋을까요?">
    <p>필요할 때 확인할 짧은 설명과 사용 안내를 담습니다.</p>
    <p>
      <a href="/components/alert">Alert 예시 보기</a>
    </p>
  </AccordionItem>
  <AccordionItem
    title={
      <Box as="span" display="inline-flex" alignItems="center" gap="var(--ids-space-02)">
        <SettingsIcon />
        알림 설정은 어디서 변경하나요?
      </Box>
    }
  >
    <p>설정 화면에서 이메일과 활동 알림을 변경할 수 있습니다.</p>
  </AccordionItem>
</Accordion>`;
