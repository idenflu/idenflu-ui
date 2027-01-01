import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Button, Stepper } from "@idenflu/idf-ui-react";
import { GridIcon, CalendarIcon, CheckIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";

export function StepperDemos() {
  const [current, setCurrent] = React.useState(0);
  const steps = ["기본 정보", "팀원 초대", "확인"];
  const titleRef = React.useRef<HTMLElement>(null);
  const focusTitle = React.useRef(false);
  React.useLayoutEffect(() => {
    if (!focusTitle.current) return;
    focusTitle.current = false;
    titleRef.current?.focus();
  }, [current]);
  const go = (next: number) => {
    // The pressed button becomes disabled at the first and last step, so focus moves to the new step title.
    focusTitle.current = next === 0 || next === steps.length - 1;
    setCurrent(next);
  };
  return (
    <>
      <Section
        title="단계 진행"
        description="이전·다음 버튼으로 단계를 이동하며 현재 단계와 완료된 단계를 구분합니다."
      >
        <ExampleSource id="doc-components-stepper-section-3" code={usage}>
          <Stepper
            aria-label="프로젝트 생성 단계"
            steps={steps}
            currentStep={current}
          />
          <div className="step-panel">
            <strong ref={titleRef} tabIndex={-1}>{steps[current]}</strong>
            <p>
              {current === 0
                ? "프로젝트 정보를 입력합니다."
                : current === 1
                ? "함께 작업할 팀원을 초대합니다."
                : "입력한 내용을 확인합니다."}
            </p>
          </div>
          <div className="site-row">
            <Button
              variant="outline"
              disabled={current === 0}
              onClick={() => go(current - 1)}
            >
              이전
            </Button>
            <Button
              disabled={current === steps.length - 1}
              onClick={() => go(current + 1)}
            >
              다음
            </Button>
          </div>
        </ExampleSource>
      </Section>
      <Section
        id="stepper-usage"
        numbered={false}
        title="사용 기준"
        description="Stepper는 정해진 순서로 진행하는 과정에서 현재 단계와 완료한 단계를 표시합니다."
      >
        <ul className="site-stack">
          <li>단계 항목은 누를 수 없는 표시용 목록입니다. 이전·다음 버튼과 현재 단계는 호출부에서 관리합니다.</li>
          <li>놓인 영역이 좁아 단계 이름의 단어가 한 줄에 들어가지 않거나 화면이 600px 이하이면 단계를 세로로 배치합니다. 옆 패널이나 Dialog에 넣을 때 따로 설정하지 않습니다.</li>
          <li>단계 이름 없이 진행 정도만 보여 주면 SegmentedProgress를 사용합니다.</li>
          <li>순서 없이 같은 수준의 내용을 오가며 보여 줄 때는 Tabs를 사용합니다.</li>
          <li>단계 목록에는 aria-label로 과정의 이름을 지정합니다. 현재 항목에는 aria-current="step"이 적용되고, 완료한 단계는 이름 뒤에 화면에 보이지 않는 ‘완료’를 붙여 보조 기술에 알립니다. 문구는 LocaleProvider의 stepper.completed로 바꿉니다.</li>
        </ul>
      </Section>
      <Section
        title="아이콘이 있는 단계"
        description="단계 이름과 함께 아이콘을 표시합니다."
      >
        <ExampleFrame language="tsx" label="아이콘이 있는 단계 코드" code={iconCode}>
          <Stepper
            aria-label="프로젝트 작업 단계"
            steps={[
              <span className="site-icon-label">
                <GridIcon />
                구성
              </span>,
              <span className="site-icon-label">
                <CalendarIcon />
                일정
              </span>,
              <span className="site-icon-label">
                <CheckIcon />
                확인
              </span>,
            ]}
            currentStep={1}
          />
        </ExampleFrame>
      </Section>
      <APIReference />
    </>
  );
}

const usage = `import { useLayoutEffect, useRef, useState } from 'react';
import { Box, Button, Stepper } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const steps = ['기본 정보', '팀원 초대', '확인'];
const descriptions = [
  '프로젝트 정보를 입력합니다.',
  '함께 작업할 팀원을 초대합니다.',
  '입력한 내용을 확인합니다.',
];

export function StepperExample() {
  const [current, setCurrent] = useState(0);
  const titleRef = useRef<HTMLElement>(null);
  const focusTitle = useRef(false);
  useLayoutEffect(() => {
    if (!focusTitle.current) return;
    focusTitle.current = false;
    titleRef.current?.focus();
  }, [current]);
  const go = (next: number) => {
    // 첫 단계와 마지막 단계에서는 누른 버튼이 비활성화되므로 바뀐 단계 제목으로 포커스를 옮깁니다.
    focusTitle.current = next === 0 || next === steps.length - 1;
    setCurrent(next);
  };
  return <Box display="grid" gap="var(--ids-space-06)">
    <Stepper aria-label="프로젝트 생성 단계" steps={steps} currentStep={current} />
    <Box padding="var(--ids-space-05)" backgroundColor="var(--ids-surface)">
      <strong ref={titleRef} tabIndex={-1}>{steps[current]}</strong>
      <p>{descriptions[current]}</p>
    </Box>
    <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
      <Button variant="outline" disabled={current === 0} onClick={() => go(current - 1)}>
        이전
      </Button>
      <Button disabled={current === steps.length - 1} onClick={() => go(current + 1)}>
        다음
      </Button>
    </Box>
  </Box>;
}`;

const iconCode = `import { Box, Stepper } from "@idenflu/idf-ui-react";
import { GridIcon, CalendarIcon, CheckIcon } from "@idenflu/idf-ui-react/icons";

<Stepper
  aria-label="프로젝트 작업 단계"
  steps={[
    <Box as="span" display="inline-flex" alignItems="center" gap="var(--ids-space-02)">
      <GridIcon />
      구성
    </Box>,
    <Box as="span" display="inline-flex" alignItems="center" gap="var(--ids-space-02)">
      <CalendarIcon />
      일정
    </Box>,
    <Box as="span" display="inline-flex" alignItems="center" gap="var(--ids-space-02)">
      <CheckIcon />
      확인
    </Box>,
  ]}
  currentStep={1}
/>`;
