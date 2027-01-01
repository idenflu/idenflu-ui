import { Button } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

export const ButtonBasicDemos = () => {
  return (
    <Section
      id="button-usage"
      title="기본 사용법"
      description="variant와 color를 생략하면 채운 default 외형과 primary 색상으로 표시합니다. 화면의 주요 동작에 사용합니다."
    >
      <ExampleFrame
        layout="center"
        label="기본 사용법 코드"
        language="jsx"
        code={`import { Button } from "@idenflu/idf-ui-react";

<Button>저장</Button>`}
      >
        <Button onClick={() => console.log("저장 버튼을 눌렀습니다.")}>
          저장
        </Button>
      </ExampleFrame>
    </Section>
  );
};
