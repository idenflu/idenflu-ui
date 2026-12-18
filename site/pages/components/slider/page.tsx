import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Grid, SlideDescription, Slider, Slides, SlideTitle } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { sizes } from "../control-sizes";
import { APIReference } from "./api-reference";
import { SlidesControlledDemo } from "./slides-controlled-demo";

function SliderExample({
  id,
  label,
  initialValue = 50,
  step = 1,
  disabled = false,
  size,
}: {
  id: string;
  label: string;
  initialValue?: number;
  step?: number;
  disabled?: boolean;
  size?: (typeof sizes)[number];
}) {
  const [value, setValue] = React.useState(initialValue);
  return (
    <div
      className={`slider-field site-stack${
        disabled ? " is-disabled" : ""
      }`}
      data-size={size}
    >
      <div className="slider-label">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>{value}%</output>
      </div>
      <Slider
        id={id}
        min={0}
        max={100}
        step={step}
        value={value}
        onValueChange={setValue}
        disabled={disabled}
      />
      <div className="range-ends" aria-hidden="true">
        <span>0</span>
        {step > 1 && <span>50</span>}
        <span>100</span>
      </div>
    </div>
  );
}

export function SliderDemos() {
  return (
    <>
      <Section
        title="슬라이더"
        description="값과 범위를 함께 표시합니다. 방향키로도 값을 조절할 수 있습니다."
      >
        <Grid
          columns={{ base: 1, sm: 3 }}
          gap={24}
          alignItems="start"
          className="site-size-grid"
        >
          <div className="site-example">
            <SliderExample id="site-slider" label="진행률" />
          </div>
          <div className="site-example">
            <SliderExample
              id="site-slider-step"
              label="단계별 조절"
              initialValue={60}
              step={10}
            />
            <p className="site-caption">10 단위로 조절합니다.</p>
          </div>
          <div className="site-example">
            <SliderExample
              id="site-slider-disabled"
              label="비활성"
              initialValue={35}
              disabled
            />
          </div>
        </Grid>
        <ExampleSource id="doc-components-slider-section-4" code={usage} />
      </Section>
      <Section
        id="slider-label"
        title="필드 레이블"
        description="label을 지정하면 다른 입력 필드와 같은 레이블을 슬라이더에 연결합니다. hideLabel은 레이블을 화면에서만 숨깁니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          gap={24}
          alignItems="start"
          className="site-size-grid"
        >
          <div className="site-example">
            <Slider label="볼륨" defaultValue={40} />
          </div>
          <div className="site-example">
            <Slider label="밝기" hideLabel defaultValue={70} />
            <p className="site-caption">레이블은 보조 기술에만 전달합니다.</p>
          </div>
        </Grid>
        <ExampleSource id="slider-label-code" code={labelUsage} />
      </Section>
      <Section
        title="사이즈"
        description="SM·MD·LG의 조작 영역과 손잡이 크기를 비교해보세요."
      >
        <Grid
          columns={{ base: 1, sm: 3 }}
          gap={24}
          alignItems="start"
          className="site-size-grid"
        >
          {sizes.map((size) => (
            <div key={size} className="site-example">
              <SliderExample
                id={`site-slider-${size}`}
                label={`${size.toUpperCase()} 슬라이더`}
                size={size}
              />
            </div>
          ))}
        </Grid>
      </Section>
      <Section
        title="슬라이드"
        description="이전·다음 버튼으로 순서가 있는 콘텐츠를 확인합니다."
      >
        <Slides
          label="프로젝트 안내"
          slides={[
            <>
              <SlideTitle>프로젝트 시작</SlideTitle>
              <SlideDescription>
                먼저 프로젝트 이름과 목적을 정합니다. 함께 작업할 대상을 짧고
                명확하게 설명하세요.
              </SlideDescription>
            </>,
            <>
              <SlideTitle size="title" weight="bold" align="center">
                팀원 초대
              </SlideTitle>
              <SlideDescription size="caption" align="center">
                필요한 팀원을 초대하고 역할을 나눕니다. 작업에 필요한 권한만
                부여하세요.
              </SlideDescription>
            </>,
            <>
              <SlideTitle>설정 확인</SlideTitle>
              <SlideDescription>
                입력한 정보와 참여자를 검토합니다. 준비가 끝나면 프로젝트를
                시작하세요.
              </SlideDescription>
            </>,
          ]}
        />
      </Section>
      <SlidesControlledDemo />
      <APIReference />
    </>
  );
}

const usage = `import { useState } from 'react';
import { Slider } from '@idenflu/idf-ui-react';

const [value, setValue] = useState(50);

<label htmlFor="progress">진행률</label>
<Slider id="progress" min={0} max={100} value={value} onValueChange={setValue} />
<output htmlFor="progress">{value}%</output>`;

const labelUsage = `import { Slider } from '@idenflu/idf-ui-react';

<Slider label="볼륨" defaultValue={40} />
<Slider label="밝기" hideLabel defaultValue={70} />`;
