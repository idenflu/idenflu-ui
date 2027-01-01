import { ExampleSource } from "../../../components/ExampleSource";
import { Grid, BarsSpinner, Button, DotsSpinner, DualRingSpinner, RingSpinner } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { APIReference, StyleReference } from "./api-reference";
import { SpinnerPlaygroundDemos } from "./playground-demo";
import { SpinnerVariantDemo } from "./variant-demo";

export function SpinnerDemos() {
  return (
    <>
      <Section
        id="spinner-variants"
        title="스피너"
        description="완료까지 걸리는 시간을 알 수 없는 작업에 사용합니다. 모양마다 컴포넌트가 있어 그 모양에서 쓸 수 있는 속성만 지정합니다."
      >
        <ExampleFrame language="tsx" label="스피너 모양 코드" code={variantCode}>
          <div className="site-sample-grid">
            {(
              [
                {
                  Shape: RingSpinner,
                  title: "기본 링",
                  description: "길이가 변하는 회전 호",
                },
                {
                  Shape: DualRingSpinner,
                  title: "듀얼 링",
                  description: "서로를 따라가는 두 호",
                },
                { Shape: DotsSpinner, title: "도트", description: "차례로 커지는 세 점" },
                { Shape: BarsSpinner, title: "막대", description: "물결처럼 움직이는 막대" },
              ] as const
            ).map((item) => (
              <div
                className="site-example site-stack"
                key={item.title}
              >
                <div className="site-row">
                  <item.Shape label={`${item.title} 로딩 중`} />
                </div>
                <h3 className="site-example-title">{item.title}</h3>
                <p className="site-caption">{item.description}</p>
              </div>
            ))}
          </div>
        </ExampleFrame>
      </Section>
      <Section
        id="spinner-usage"
        numbered={false}
        title="사용 기준"
        description="Spinner는 완료까지 걸리는 시간을 알 수 없는 작업이 진행 중임을 알립니다."
      >
        <ul className="site-stack">
          <li>진행률을 알 수 있는 작업은 <a className="foundation-token-link" href="#/components/progress">Progress</a>, 불러올 콘텐츠의 배치를 미리 보여 줄 수 있으면 <a className="foundation-token-link" href="#/components/skeleton">Skeleton</a>을 사용합니다.</li>
          <li>목록을 그대로 둔 채 고른 항목의 상세만 조회하는 대기는 <a className="foundation-token-link" href="#/patterns/master-detail">목록과 상세 분할</a>에서 확인합니다.</li>
          <li>짧은 조회에서 깜빡임을 줄이려면 delay를 200ms 정도로 지정합니다. 대기 중에도 스피너의 자리는 유지됩니다.</li>
          <li>기기의 동작 줄이기 설정을 켜면 모양이 멈춥니다. 어떤 작업이 진행 중인지 문구를 함께 표시합니다.</li>
          <li>버튼을 눌러 시작한 작업에는 Button의 loading을 사용할 수 있습니다. 처리 중에는 버튼을 비활성화하고 스피너를 표시하며, 끝나면 버튼에 포커스를 돌려줍니다.</li>
          <li>Spinner는 status 역할입니다. 옆에 작업 문구를 함께 표시하면 Spinner에 aria-hidden을 지정하고 문구를 감싼 요소에 role="status"를 둡니다.</li>
        </ul>
      </Section>
      <SpinnerPlaygroundDemos />
      <Section
        id="spinner-shape-options"
        numbered={false}
        title="모양별 속성"
        description="선 두께, 호의 길이, 개수와 간격을 조절합니다. 도트와 막대는 개수나 간격을 늘리면 내용에 맞춰 넓어지고 높이는 그대로입니다."
      >
        <ExampleFrame language="tsx" label="스피너 모양별 속성 코드" code={shapeOptionsCode}>
          <div className="site-sample-grid">
            <div className="site-example site-stack">
              <div className="site-row">
                <RingSpinner size="lg" thickness={2} arcLength={40} label="목록 조회 중" />
              </div>
              <h3 className="site-example-title">RingSpinner</h3>
              <p className="site-caption">얇은 선과 짧은 호</p>
            </div>
            <div className="site-example site-stack">
              <div className="site-row">
                <DualRingSpinner size="lg" thickness={4} gap={8} track label="파일 동기화 중" />
              </div>
              <h3 className="site-example-title">DualRingSpinner</h3>
              <p className="site-caption">가까운 두 호와 배경 원</p>
            </div>
            <div className="site-example site-stack">
              <div className="site-row">
                <DotsSpinner size="lg" count={5} gap={6} animation="bounce" label="응답 대기 중" />
              </div>
              <h3 className="site-example-title">DotsSpinner</h3>
              <p className="site-caption">차례로 튀어 오르는 다섯 점</p>
            </div>
            <div className="site-example site-stack">
              <div className="site-row">
                <BarsSpinner size="lg" count={5} barWidth={3} radius={0} label="보고서 저장 중" />
              </div>
              <h3 className="site-example-title">BarsSpinner</h3>
              <p className="site-caption">얇고 각진 다섯 막대</p>
            </div>
          </div>
        </ExampleFrame>
      </Section>
      <SpinnerVariantDemo />
      <Section id="spinner-sizes" title="사이즈" description="버튼 안에는 sm, 넓은 영역에는 lg나 xl을 사용합니다. 도트와 막대의 기본 너비는 높이보다 8px 더 깁니다.">
        <ExampleFrame language="tsx" label="스피너 사이즈 코드" code={sizeCode}>
          <Grid
            container
            columns={{ xs: 1, sm: 2, md: 4 }}
            gap={24}
            alignItems="start"
            className="site-size-grid"
          >
            {(
              [
                { size: "sm", label: "SM", dimension: "16px" },
                { size: "md", label: "MD", dimension: "24px" },
                { size: "lg", label: "LG", dimension: "32px" },
                { size: "xl", label: "XL", dimension: "48px" },
              ] as const
            ).map((item) => (
              <div key={item.size} className="site-example">
                <div className="site-row">
                  <RingSpinner size={item.size} label={`${item.label} 로딩 중`} />
                  <strong>{item.label}</strong>
                  <span className="site-caption">{item.dimension}</span>
                </div>
              </div>
            ))}
          </Grid>
        </ExampleFrame>
      </Section>
      <Section
        id="spinner-colors"
        title="색상과 사용 예시"
        description="배경에 대비되는 색상을 사용하고 현재 작업을 짧은 문구로 설명합니다."
      >
        <ExampleSource id="doc-components-spinner-section-6" code={usage}>
          <div className="site-sample-grid">
            <div className="site-example site-stack">
              <h3 className="site-example-title">Primary</h3>
              <div className="site-row" role="status">
                <RingSpinner size="sm" color="primary" aria-hidden="true" />
                불러오는 중
              </div>
            </div>
            <div className="site-example site-stack">
              <h3 className="site-example-title">Neutral</h3>
              <div className="site-row" role="status">
                <RingSpinner size="sm" color="neutral" aria-hidden="true" />
                동기화 중
              </div>
            </div>
            <div className="site-example site-stack">
              <h3 className="site-example-title">Inherit</h3>
              <div className="site-row site-caption" role="status">
                <DualRingSpinner size="sm" color="inherit" aria-hidden="true" />
                주문 조회 중
              </div>
            </div>
            <div className="site-example site-stack site-inverse">
              <h3 className="site-example-title">Inverse</h3>
              <div className="site-row" role="status">
                <BarsSpinner size="sm" color="inverse" aria-hidden="true" />
                불러오는 중
              </div>
            </div>
          </div>
          <div className="spinner-button-examples">
            <Button variant="outline" loading>조회</Button>
            <Button loading>저장</Button>
          </div>
        </ExampleSource>
      </Section>
      <APIReference />
      <StyleReference />
    </>
  );
}

const variantCode = `import { BarsSpinner, DotsSpinner, DualRingSpinner, RingSpinner } from "@idenflu/idf-ui-react";

<RingSpinner label="기본 링 로딩 중" />
<DualRingSpinner label="듀얼 링 로딩 중" />
<DotsSpinner label="도트 로딩 중" />
<BarsSpinner label="막대 로딩 중" />`;

const shapeOptionsCode = `import { BarsSpinner, DotsSpinner, DualRingSpinner, RingSpinner } from "@idenflu/idf-ui-react";

<RingSpinner size="lg" thickness={2} arcLength={40} label="목록 조회 중" />
<DualRingSpinner size="lg" thickness={4} gap={8} track label="파일 동기화 중" />
<DotsSpinner size="lg" count={5} gap={6} animation="bounce" label="응답 대기 중" />
<BarsSpinner size="lg" count={5} barWidth={3} radius={0} label="보고서 저장 중" />`;

const sizeCode = `import { RingSpinner } from "@idenflu/idf-ui-react";

<RingSpinner size="sm" label="SM 로딩 중" />
<RingSpinner size="md" label="MD 로딩 중" />
<RingSpinner size="lg" label="LG 로딩 중" />
<RingSpinner size="xl" label="XL 로딩 중" />`;

export const usage = `import { BarsSpinner, Box, Button, DualRingSpinner, RingSpinner } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function SpinnerExample() {
  return <Box display="grid" gap="var(--ids-space-04)">
    <Box display="flex" alignItems="center" gap="var(--ids-space-02)" role="status">
      <RingSpinner size="sm" color="primary" aria-hidden="true" />
      불러오는 중
    </Box>
    <Box display="flex" alignItems="center" gap="var(--ids-space-02)" role="status">
      <RingSpinner size="sm" color="neutral" aria-hidden="true" />
      동기화 중
    </Box>
    <Box display="flex" alignItems="center" gap="var(--ids-space-02)" color="var(--ids-text-secondary)" role="status">
      <DualRingSpinner size="sm" color="inherit" aria-hidden="true" />
      주문 조회 중
    </Box>
    <Box
      display="flex"
      alignItems="center"
      gap="var(--ids-space-02)"
      padding="var(--ids-space-05)"
      backgroundColor="var(--ids-surface-inverse)"
      color="var(--ids-text-on-color)"
      role="status"
    >
      <BarsSpinner size="sm" color="inverse" aria-hidden="true" />
      불러오는 중
    </Box>
    <Box display="flex" flexWrap="wrap" gap="var(--ids-space-02)">
      <Button variant="outline" loading>조회</Button>
      <Button loading>저장</Button>
    </Box>
  </Box>;
}`;
