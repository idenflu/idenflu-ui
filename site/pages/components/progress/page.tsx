import { ExampleSource } from "../../../components/ExampleSource";
import * as React from "react";
import { Grid, Button, CircleProgress, Progress, SegmentedProgress, Slider } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";

function ProgressExample({
  label,
  value,
  color = "info",
  description,
}: {
  label: string;
  value: number;
  color?: "info" | "primary" | "success" | "warning" | "danger";
  description?: string;
}) {
  return (
    <div className="site-progress-example">
      <div className="site-progress-meta">
        <span>{label}</span>
        <strong>{value}%</strong>
      </div>
      <Progress value={value} max={100} color={color} aria-label={label} />
      {description && <p className="site-caption">{description}</p>}
    </div>
  );
}

function ProgressMotionExample() {
  const total = 5;
  const [step, setStep] = React.useState(0);
  const percent = (step / total) * 100;

  return (
    <Section
      id="progress-motion"
      title="값 변경 애니메이션"
      className="site-progress-section"
      description="단계를 바꾸면 선형, 원형, 분할형 진행률의 전환을 한 번에 비교할 수 있습니다."
    >
      <ExampleFrame language="tsx" label="진행률 값 변경 코드" code={motionCode}>
        <div className="site-example">
          <div className="site-sample-grid">
            <ProgressExample label="선형 진행률" value={percent} />
            <div className="site-progress-circle-sample">
              <CircleProgress value={percent} label="원형 진행률" />
              <span>원형 진행률</span>
            </div>
            <div className="site-progress-example">
              <div className="site-progress-meta">
                <span>분할 진행률</span>
                <strong>
                  {step} / {total} 단계
                </strong>
              </div>
              <SegmentedProgress value={step} total={total} label="분할 진행률" />
            </div>
          </div>
          <div className="site-row">
            <Button
              type="button"
              variant="outline"
              disabled={step === 0}
              onClick={() => setStep((current) => Math.max(0, current - 1))}
            >
              이전 단계
            </Button>
            <Button
              type="button"
              disabled={step === total}
              onClick={() => setStep((current) => Math.min(total, current + 1))}
            >
              다음 단계
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={step === 0}
              onClick={() => setStep(0)}
            >
              초기화
            </Button>
          </div>
        </div>
      </ExampleFrame>
    </Section>
  );
}

function ProgressUnknownExample() {
  const [value, setValue] = React.useState<number>();

  return (
    <Section
      id="progress-indeterminate"
      numbered={false}
      title="진행률을 모를 때"
      className="site-progress-section"
      description="value를 생략하면 막대가 트랙을 따라 움직여 아직 시작하지 않은 0%와 구분됩니다. 전체 양을 알게 되면 value를 지정해 비율로 바꿉니다."
    >
      <ExampleFrame language="tsx" label="진행률을 모를 때 코드" code={unknownCode}>
        <div className="site-example">
          <div className="site-sample-grid">
            <div className="site-progress-example">
              <div className="site-progress-meta">
                <span>대기 중인 파일</span>
                <strong>0%</strong>
              </div>
              <Progress value={0} max={100} aria-label="대기 중인 파일" />
            </div>
            <div className="site-progress-example">
              <div className="site-progress-meta">
                <span>보고서 내보내기</span>
                <strong role="status">{value === undefined ? "처리할 양 확인 중" : `${value}%`}</strong>
              </div>
              <Progress value={value} max={100} aria-label="보고서 내보내기" />
            </div>
          </div>
          <div className="site-row">
            <Button type="button" disabled={value !== undefined} onClick={() => setValue(40)}>
              확인 완료
            </Button>
            <Button type="button" variant="outline" disabled={value === undefined} onClick={() => setValue(undefined)}>
              다시 확인
            </Button>
          </div>
        </div>
      </ExampleFrame>
      <p className="site-caption">
        운영체제에서 움직임 줄이기를 켜면 막대가 움직이지 않고 사선 무늬로 표시됩니다.
        보조 기술에는 현재 값이 없는 진행 표시로 전달되므로 상황을 문구로 함께 안내합니다.
      </p>
    </Section>
  );
}

export function ProgressDemos() {
  const [value, setValue] = React.useState(60);
  return (
    <>
      <Section
        title="기본 사용"
        className="site-progress-section"
        description="전체 작업량을 알 수 있을 때 사용합니다. 작업 이름, 진행률, 보조 설명을 함께 표시합니다."
      >
        <ExampleSource id="doc-components-progress-section-6" code={usage}>
          <div className="site-progress-playground">
            <div className="site-progress-preview">
              <ProgressExample
                label="파일 업로드"
                value={value}
                color={value === 100 ? "success" : "info"}
                description={
                  value === 0
                    ? "업로드를 시작하기 전입니다."
                    : value === 100
                    ? "모든 파일의 업로드가 완료되었습니다."
                    : `전체 100MB 중 ${value}MB를 업로드했습니다.`
                }
              />
            </div>
            <div className="site-progress-controls">
              <label htmlFor="progress-example">진행률 조정</label>
              <Slider
                id="progress-example"
                value={value}
                onValueChange={setValue}
                aria-valuetext={`${value}%`}
              />
              <output htmlFor="progress-example">{value}%</output>
            </div>
          </div>
        </ExampleSource>
      </Section>
      <Section
        id="progress-usage"
        numbered={false}
        title="사용 기준"
        description="작업이 얼마나 진행되었는지 알 수 있을 때 진행 표시를 사용합니다."
      >
        <ul className="site-stack">
          <li>파일 업로드처럼 전체 양을 알 수 있는 작업은 Progress, 정해진 단계 수는 SegmentedProgress, 카드처럼 좁은 영역의 비율은 CircleProgress를 사용합니다.</li>
          <li>전체 양을 확인하는 동안에도 막대의 자리를 유지하려면 value를 생략한 Progress를 사용합니다. 완료 시점을 알 수 없는 짧은 대기는 <a className="foundation-token-link" href="#/components/spinner">Spinner</a>, 불러올 콘텐츠의 배치를 미리 보여 줄 때는 <a className="foundation-token-link" href="#/components/skeleton">Skeleton</a>을 사용합니다.</li>
          <li>파일마다 전송률과 실패를 따로 표시하는 화면은 <a className="foundation-token-link" href="#/patterns/files">파일 관리</a>에서 확인합니다.</li>
          <li>단계마다 이름을 보여 줘야 하면 Stepper를 사용합니다.</li>
          <li>진행 표시에는 무엇의 진행률인지 이름을 지정하고, 색상과 함께 현재 상황을 문구로 설명합니다.</li>
        </ul>
      </Section>
      <ProgressUnknownExample />
      <ProgressMotionExample />
      <Section
        title="상태별 표현"
        className="site-progress-section"
        description="같은 크기의 예시에서 상태를 비교합니다. 색상과 함께 현재 상황을 문구로 설명합니다."
      >
        <ExampleFrame language="tsx" label="상태별 진행률 코드" code={colorCode}>
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            {(
              [
                {
                  label: "파일 업로드 중",
                  value: 60,
                  color: "info",
                  description: "작업이 정상적으로 진행되고 있습니다.",
                },
                {
                  label: "업로드 완료",
                  value: 100,
                  color: "success",
                  description: "모든 파일이 업로드되었습니다.",
                },
                {
                  label: "저장 공간 주의",
                  value: 80,
                  color: "warning",
                  description: "전체 용량의 80%를 사용하고 있습니다.",
                },
                {
                  label: "동기화 중단",
                  value: 35,
                  color: "danger",
                  description: "연결을 확인한 뒤 다시 시도해주세요.",
                },
              ] as const
            ).map((item) => (
              <div className="site-example" key={item.color}>
                <ProgressExample {...item} />
              </div>
            ))}
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        id="progress-color-role"
        title="기본 색과 브랜드 색"
        className="site-progress-section"
        description={'color를 생략하면 Info 상태색으로 채워 앱이 브랜드 색을 바꿔도 진행 표시의 색이 유지됩니다. 브랜드를 강조할 진행 표시에만 color="primary"를 지정합니다.'}
      >
        <ExampleFrame language="tsx" label="기본 색과 브랜드 색 진행률 코드" code={roleCode}>
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <div className="site-example">
              <ProgressExample
                label="기본 Info"
                value={60}
                description="color를 생략하거나 info를 지정합니다."
              />
              <SegmentedProgress value={3} total={5} label="기본 Info 분할 진행률" />
            </div>
            <div className="site-example">
              <ProgressExample
                label="브랜드 Primary"
                value={60}
                color="primary"
                description="브랜드 단계를 따릅니다."
              />
              <SegmentedProgress
                value={3}
                total={5}
                color="primary"
                label="브랜드 Primary 분할 진행률"
              />
            </div>
          </Grid>
        </ExampleFrame>
        <p className="site-caption">
          기본 브랜드는 Blue라서 두 색이 같습니다. 화면 조정에서 Primary 색을
          바꾸면 브랜드 진행 표시만 바뀝니다. 남은 구간(트랙)은 두 색 모두와
          3:1 이상 구분되도록 라이트는 #EFEFEF, 다크는 #4F4F4F를 씁니다.
        </p>
      </Section>
      <Section
        title="두께 비교"
        className="site-progress-section"
        description="모두 60%로 표시해 두께를 비교합니다. 기본은 8px이며, 표시 공간에 따라 선택합니다."
      >
        <ExampleFrame language="tsx" label="진행률 두께 코드" code={thicknessCode}>
          <div className="site-example site-progress-thickness">
            {(
              [
                { value: "thin", label: "얇게", height: 4 },
                { value: "normal", label: "기본", height: 8 },
                { value: "thick", label: "두껍게", height: 12 },
              ] as const
            ).map((item) => (
              <div
                className="site-progress-thickness-row"
                key={item.value}
              >
                <div>
                  <span>{item.label}</span>
                  <small>{item.height}px</small>
                </div>
                <Progress
                  value={60}
                  max={100}
                  thickness={item.value}
                  aria-label={`${item.label} ${item.height}px 진행률`}
                />
              </div>
            ))}
          </div>
        </ExampleFrame>
      </Section>
      <Section
        title="형태별 사용"
        className="site-progress-section"
        description="단계 수를 보여줄 때는 분할형, 작은 영역에 비율을 보여줄 때는 원형을 사용합니다."
      >
        <ExampleFrame language="tsx" label="분할형과 원형 진행률 코드" code={shapeCode}>
          <Grid
            container
            columns={{ xs: 1, sm: 2 }}
            rowGap={24}
            columnGap={32}
            alignItems="start"
            className="site-field-grid"
          >
            <div className="site-example">
              <div>
                <h3 className="site-example-title">분할형</h3>
                <p className="site-caption">
                  단계가 정해진 설정이나 등록 과정
                </p>
              </div>
              <div className="site-progress-shape">
                <div className="site-progress-example">
                  <div className="site-progress-meta">
                    <span>프로젝트 설정</span>
                    <strong>3 / 5 단계</strong>
                  </div>
                  <SegmentedProgress
                    value={3}
                    total={5}
                    label="프로젝트 설정 진행률"
                  />
                </div>
              </div>
            </div>
            <div className="site-example">
              <div>
                <h3 className="site-example-title">원형</h3>
                <p className="site-caption">
                  카드나 요약 영역의 진행 상태
                </p>
              </div>
              <div className="site-progress-shape site-progress-circles">
                <div className="site-progress-circle-sample">
                  <CircleProgress value={60} label="원형 진행률" />
                  <span>진행 중</span>
                </div>
                <div className="site-progress-circle-sample">
                  <CircleProgress
                    value={100}
                    label="원형 완료"
                    color="success"
                  />
                  <span>완료</span>
                </div>
              </div>
            </div>
          </Grid>
        </ExampleFrame>
      </Section>
      <APIReference />
    </>
  );
}

export const usage = `import { useState } from 'react';
import { Box, Progress, Slider } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ProgressUploadExample() {
  const [value, setValue] = useState(60);
  return <Box display="grid" gap="var(--ids-space-04)" maxWidth={480}>
    <Box display="grid" gap="var(--ids-space-02)">
      <Box display="flex" justifyContent="space-between" gap="var(--ids-space-04)">
        <span>파일 업로드</span>
        <strong>{value}%</strong>
      </Box>
      <Progress
        value={value}
        max={100}
        color={value === 100 ? 'success' : 'info'}
        aria-label="파일 업로드"
      />
      <p>
        {value === 0
          ? '업로드를 시작하기 전입니다.'
          : value === 100
          ? '모든 파일의 업로드가 완료되었습니다.'
          : '전체 100MB 중 ' + value + 'MB를 업로드했습니다.'}
      </p>
    </Box>
    <Slider label="진행률 조정" value={value} onValueChange={setValue} aria-valuetext={value + '%'} />
  </Box>;
}`;

const unknownCode = `import { useState } from 'react';
import { Box, Button, Progress } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ProgressUnknownExample() {
  const [value, setValue] = useState<number>();
  return <Box display="grid" gap="var(--ids-space-04)" maxWidth={480}>
    <Box display="flex" justifyContent="space-between" gap="var(--ids-space-04)">
      <span>보고서 내보내기</span>
      <strong role="status">{value === undefined ? '처리할 양 확인 중' : value + '%'}</strong>
    </Box>
    <Progress value={value} max={100} aria-label="보고서 내보내기" />
    <Box display="flex" gap="var(--ids-space-02)">
      <Button disabled={value !== undefined} onClick={() => setValue(40)}>확인 완료</Button>
      <Button variant="outline" disabled={value === undefined} onClick={() => setValue(undefined)}>다시 확인</Button>
    </Box>
  </Box>;
}`;

const motionCode = `import { useState } from 'react';
import { Box, Button, CircleProgress, Progress, SegmentedProgress } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const total = 5;

export function ProgressMotionExample() {
  const [step, setStep] = useState(0);
  const percent = (step / total) * 100;
  return <Box display="grid" gap="var(--ids-space-05)">
    <Progress value={percent} max={100} aria-label="선형 진행률" />
    <CircleProgress value={percent} label="원형 진행률" />
    <SegmentedProgress value={step} total={total} label="분할 진행률" />
    <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
      <Button variant="outline" disabled={step === 0} onClick={() => setStep(current => Math.max(0, current - 1))}>
        이전 단계
      </Button>
      <Button disabled={step === total} onClick={() => setStep(current => Math.min(total, current + 1))}>
        다음 단계
      </Button>
      <Button variant="ghost" disabled={step === 0} onClick={() => setStep(0)}>
        초기화
      </Button>
    </Box>
  </Box>;
}`;

const colorCode = `import { Progress } from "@idenflu/idf-ui-react";

<Progress value={60} max={100} color="info" aria-label="파일 업로드 중" />
<Progress value={100} max={100} color="success" aria-label="업로드 완료" />
<Progress value={80} max={100} color="warning" aria-label="저장 공간 주의" />
<Progress value={35} max={100} color="danger" aria-label="동기화 중단" />`;

const roleCode = `import { Progress, SegmentedProgress } from "@idenflu/idf-ui-react";

// 기본 Info: 브랜드를 바꿔도 Blue 상태색을 유지합니다.
<Progress value={60} max={100} aria-label="기본 Info" />
<SegmentedProgress value={3} total={5} label="기본 Info 분할 진행률" />

// 브랜드 Primary: --ids-color-brand-* 단계를 따릅니다.
<Progress value={60} max={100} color="primary" aria-label="브랜드 Primary" />
<SegmentedProgress value={3} total={5} color="primary" label="브랜드 Primary 분할 진행률" />`;

const thicknessCode = `import { Progress } from "@idenflu/idf-ui-react";

<Progress value={60} max={100} thickness="thin" aria-label="얇게 4px 진행률" />
<Progress value={60} max={100} aria-label="기본 8px 진행률" />
<Progress value={60} max={100} thickness="thick" aria-label="두껍게 12px 진행률" />`;

const shapeCode = `import { CircleProgress, SegmentedProgress } from "@idenflu/idf-ui-react";

<SegmentedProgress value={3} total={5} label="프로젝트 설정 진행률" />

<CircleProgress value={60} label="원형 진행률" />
<CircleProgress value={100} label="원형 완료" color="success" />`;
