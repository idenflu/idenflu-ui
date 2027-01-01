import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Grid, SlideDescription, Slider, Slides, SlideTitle } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { sizes } from "../control-sizes";
import { APIReference, KeyboardReference } from "./api-reference";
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
        <ExampleSource id="doc-components-slider-section-4" code={usage}>
          <Grid
            container
            columns={{ xs: 1, md: 3 }}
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
        </ExampleSource>
      </Section>
      <Section
        id="slider-usage-guide"
        numbered={false}
        title="사용 기준"
        description="정확한 수치보다 범위 안의 상대적인 위치가 중요할 때 Slider를 사용합니다."
      >
        <ul>
          <li>
            정확한 숫자를 입력하거나 범위가 넓으면 NumberField를 사용합니다.
            Slider 옆에 현재 값을 함께 표시합니다.
          </li>
          <li>
            몇 개의 고정된 값 중에서 고를 때는 Segmented나 Select를
            사용합니다.
          </li>
          <li>
            순서대로 읽는 안내 콘텐츠는 Slides로 표시합니다. 순서 없이 내용을
            나눠 볼 때는 Tabs를 사용합니다.
          </li>
          <li>
            단계 선택처럼 앱 상태와 위치를 맞출 때는 index와 onIndexChange를
            함께 지정합니다.
          </li>
        </ul>
      </Section>
      <Section
        id="slider-label"
        title="필드 레이블"
        description="label을 지정하면 다른 입력 필드와 같은 레이블을 슬라이더에 연결합니다. hideLabel은 레이블을 화면에서만 숨깁니다."
      >
        <ExampleSource id="slider-label-code" code={labelUsage} label="필드 레이블 예시 코드">
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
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
        </ExampleSource>
      </Section>
      <Section
        title="사이즈"
        description="SM·MD·LG의 조작 영역과 손잡이 크기를 비교해보세요."
      >
        <ExampleFrame language="tsx" label="슬라이더 사이즈 예제 코드" code={sizesUsage}>
          <Grid
            container
            columns={{ xs: 1, md: 3 }}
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
        </ExampleFrame>
      </Section>
      <Section
        title="슬라이드"
        description="이전·다음 버튼으로 순서가 있는 콘텐츠를 확인합니다. 키보드로 마지막 장에 도착하면 이전 버튼, 첫 장으로 돌아오면 다음 버튼으로 포커스가 옮겨져 바로 이어서 이동할 수 있습니다."
      >
        <ExampleFrame language="tsx" label="슬라이드 예제 코드" code={slidesUsage}>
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
        </ExampleFrame>
      </Section>
      <SlidesControlledDemo />
      <APIReference />
      <KeyboardReference />
    </>
  );
}

const usage = `import { useId, useState } from 'react';
import { Box, Grid, Slider } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

function PercentSlider({ label, initialValue = 50, step = 1, disabled = false }: {
  label: string;
  initialValue?: number;
  step?: number;
  disabled?: boolean;
}) {
  const id = useId();
  const [value, setValue] = useState(initialValue);
  return (
    <Box display="grid" gap={8}>
      <Box display="flex" justifyContent="space-between" gap={8}>
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>{value}%</output>
      </Box>
      <Slider id={id} min={0} max={100} step={step}
              value={value} onValueChange={setValue} disabled={disabled} />
    </Box>
  );
}

export function SliderExample() {
  return (
    <Grid container columns={{ xs: 1, md: 3 }} gap={24} alignItems="start">
      <PercentSlider label="진행률" />
      <PercentSlider label="단계별 조절" initialValue={60} step={10} />
      <PercentSlider label="비활성" initialValue={35} disabled />
    </Grid>
  );
}`;

const labelUsage = `import { Slider } from '@idenflu/idf-ui-react';

<Slider label="볼륨" defaultValue={40} />
<Slider label="밝기" hideLabel defaultValue={70} />`;

const sizesUsage = `import { Grid, Slider } from '@idenflu/idf-ui-react';

export function SliderSizesExample() {
  return (
    <Grid container columns={{ xs: 1, md: 3 }} gap={24} alignItems="start">
      <Slider label="SM 슬라이더" size="sm" defaultValue={50} />
      <Slider label="MD 슬라이더" size="md" defaultValue={50} />
      <Slider label="LG 슬라이더" size="lg" defaultValue={50} />
    </Grid>
  );
}`;

const slidesUsage = `import { SlideDescription, Slides, SlideTitle } from '@idenflu/idf-ui-react';

export function SlidesExample() {
  return (
    <Slides
      label="프로젝트 안내"
      slides={[
        <>
          <SlideTitle>프로젝트 시작</SlideTitle>
          <SlideDescription>먼저 프로젝트 이름과 목적을 정합니다.</SlideDescription>
        </>,
        <>
          <SlideTitle size="title" weight="bold" align="center">팀원 초대</SlideTitle>
          <SlideDescription size="caption" align="center">
            필요한 팀원을 초대하고 역할을 나눕니다.
          </SlideDescription>
        </>,
        <>
          <SlideTitle>설정 확인</SlideTitle>
          <SlideDescription>입력한 정보와 참여자를 검토합니다.</SlideDescription>
        </>,
      ]}
    />
  );
}`;
