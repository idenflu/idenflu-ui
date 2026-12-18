import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Button, Icon, Stepper } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";

export function StepperDemos() {
  const [current, setCurrent] = React.useState(0);
  const steps = ["기본 정보", "팀원 초대", "확인"];
  return (
    <>
      <Section
        title="단계 진행"
        description="이전·다음 버튼으로 단계를 이동하며 현재 단계와 완료된 단계를 구분합니다."
      >
        <Stepper
          aria-label="프로젝트 생성 단계"
          steps={steps}
          currentStep={current}
        />
        <div className="step-panel">
          <strong>{steps[current]}</strong>
          <p>
            {current === 0
              ? "프로젝트 정보를 입력합니다."
              : current === 1
              ? "함께 작업할 팀원을 초대합니다."
              : "입력한 내용을 확인합니다."}
          </p>
        </div>
        <div className="react-studio-row">
          <Button
            variant="outline"
            disabled={current === 0}
            onClick={() => setCurrent(current - 1)}
          >
            이전
          </Button>
          <Button
            disabled={current === steps.length - 1}
            onClick={() => setCurrent(current + 1)}
          >
            다음
          </Button>
        </div>
        <ExampleSource id="doc-components-stepper-section-3" code={usage} />
      </Section>
      <Section
        title="아이콘이 있는 단계"
        description="단계 이름과 함께 아이콘을 표시합니다."
      >
        <Stepper
          aria-label="프로젝트 작업 단계"
          steps={[
            <span className="react-studio-icon-label">
              <Icon name="grid" />
              구성
            </span>,
            <span className="react-studio-icon-label">
              <Icon name="calendar" />
              일정
            </span>,
            <span className="react-studio-icon-label">
              <Icon name="check" />
              확인
            </span>,
          ]}
          currentStep={1}
        />
      </Section>
      <APIReference />
    </>
  );
}

const usage = `import { useState } from 'react';
import { Button, Stepper } from '@idenflu/idf-ui-react';

const [current, setCurrent] = useState(0);
const steps = ["기본 정보", "팀원 초대", "확인"];

<Stepper aria-label="프로젝트 생성 단계" steps={steps} currentStep={current} />
<Button variant="outline" disabled={current === 0} onClick={() => setCurrent(current - 1)}>이전</Button>
<Button disabled={current === steps.length - 1} onClick={() => setCurrent(current + 1)}>다음</Button>`;
