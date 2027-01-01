import * as React from "react";
import { Segmented, SlideDescription, Slides, SlideTitle } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const steps = [
  { title: "프로젝트 시작", description: "프로젝트 이름과 목적을 정합니다." },
  { title: "팀원 초대", description: "함께 작업할 팀원을 초대하고 역할을 나눕니다." },
  { title: "설정 확인", description: "입력한 정보와 참여자를 검토합니다." },
];

const controlledExample = `import { useState } from 'react';
import { Segmented, SlideDescription, Slides, SlideTitle } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const steps = [
  { title: '프로젝트 시작', description: '프로젝트 이름과 목적을 정합니다.' },
  { title: '팀원 초대', description: '함께 작업할 팀원을 초대하고 역할을 나눕니다.' },
  { title: '설정 확인', description: '입력한 정보와 참여자를 검토합니다.' },
];

export function SlidesControlledExample() {
  const [index, setIndex] = useState(0);
  return <div style={{ display: 'grid', gap: 16 }}>
    <Segmented
      label="안내 단계"
      options={steps.map((_, step) => ({ value: String(step), label: \`\${step + 1}단계\` }))}
      value={String(index)}
      onValueChange={value => setIndex(Number(value))}
    />
    <Slides
      label="프로젝트 준비 단계"
      index={index}
      onIndexChange={setIndex}
      slides={steps.map(step => <>
        <SlideTitle>{step.title}</SlideTitle>
        <SlideDescription>{step.description}</SlideDescription>
      </>)}
    />
  </div>;
}`;

/** Slides follows app state: the step selector and the previous/next buttons move the same index. */
export function SlidesControlledDemo() {
  const [index, setIndex] = React.useState(0);
  return (
    <Section
      id="slides-controlled"
      title="슬라이드 위치 제어"
      description="index와 onIndexChange로 현재 슬라이드를 앱 상태와 맞춥니다. 단계를 고르거나 이전·다음 버튼으로 이동하면 두 컨트롤이 함께 바뀝니다."
    >
      <ExampleFrame language="tsx" label="슬라이드 위치 제어 예시 코드" code={controlledExample}>
        <div className="site-stack">
          <Segmented
            label="안내 단계"
            options={steps.map((_, step) => ({ value: String(step), label: `${step + 1}단계` }))}
            value={String(index)}
            onValueChange={(value) => setIndex(Number(value))}
          />
          <Slides
            label="프로젝트 준비 단계"
            index={index}
            onIndexChange={setIndex}
            slides={steps.map((step) => (
              <React.Fragment key={step.title}>
                <SlideTitle>{step.title}</SlideTitle>
                <SlideDescription>{step.description}</SlideDescription>
              </React.Fragment>
            ))}
          />
        </div>
      </ExampleFrame>
    </Section>
  );
}
