import { ExampleSource } from "../../../components/ExampleSource";
import { Grid, Button, CodeBlock, Spinner } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";

export function SpinnerDemos() {
  return (
    <>
      <Section
        id="spinner-variants"
        title="스피너"
        description="완료까지 걸리는 시간을 알 수 없는 작업에 사용합니다."
      >
        <div className="site-sample-grid">
          {(
            [
              {
                kind: "ring",
                title: "기본 링",
                description: "일반적인 로딩 상태",
              },
              {
                kind: "dual",
                title: "듀얼 링",
                description: "간결한 회전 표시",
              },
              { kind: "dots", title: "도트", description: "짧은 대기 상태" },
              { kind: "bars", title: "막대", description: "인라인 로딩 상태" },
            ] as const
          ).map((item) => (
            <div
              className="site-example site-stack"
              key={item.kind}
            >
              <div className="site-row">
                <Spinner variant={item.kind} label={`${item.title} 로딩 중`} />
              </div>
              <h3 className="site-example-title">{item.title}</h3>
              <p className="site-caption">{item.description}</p>
            </div>
          ))}
        </div>
        <CodeBlock code={variantCode} language="tsx" copy aria-label="스피너 모양 코드" />
      </Section>
      <Section id="spinner-sizes" title="사이즈" description="주변 요소의 크기에 맞춰 선택합니다.">
        <Grid
          container
          columns={{ xs: 1, md: 3 }}
          gap={24}
          alignItems="start"
          className="site-size-grid"
        >
          {(
            [
              { size: "sm", label: "SM", dimension: "16px" },
              { size: "md", label: "MD", dimension: "24px" },
              { size: "lg", label: "LG", dimension: "32px" },
            ] as const
          ).map((item) => (
            <div key={item.size} className="site-example">
              <div className="site-row">
                <Spinner size={item.size} label={`${item.label} 로딩 중`} />
                <strong>{item.label}</strong>
                <span className="site-caption">{item.dimension}</span>
              </div>
            </div>
          ))}
        </Grid>
        <CodeBlock code={sizeCode} language="tsx" copy aria-label="스피너 사이즈 코드" />
      </Section>
      <Section
        id="spinner-colors"
        title="색상과 사용 예시"
        description="배경에 대비되는 색상을 사용하고 현재 작업을 짧은 문구로 설명합니다."
      >
        <div className="site-sample-grid">
          <div className="site-example site-stack">
            <h3 className="site-example-title">Primary</h3>
            <div className="site-row" role="status">
              <Spinner size="sm" color="primary" aria-hidden="true" />
              불러오는 중
            </div>
          </div>
          <div className="site-example site-stack">
            <h3 className="site-example-title">Neutral</h3>
            <div className="site-row" role="status">
              <Spinner size="sm" color="neutral" variant="ring" aria-hidden="true" />
              동기화 중
            </div>
          </div>
          <div className="site-example site-stack site-inverse">
            <h3 className="site-example-title">Inverse</h3>
            <div className="site-row" role="status">
              <Spinner size="sm" color="inverse" variant="bars" aria-hidden="true" />
              불러오는 중
            </div>
          </div>
        </div>
        <div className="spinner-button-examples">
          <Button variant="outline" disabled>
            <Spinner size="sm" color="neutral" aria-hidden="true" /> 불러오는 중
          </Button>
          <Button disabled>
            <Spinner size="sm" color="neutral" variant="bars" aria-hidden="true" /> 저장 중
          </Button>
        </div>
        <ExampleSource id="doc-components-spinner-section-6" code={usage} />
      </Section>
      <Section
        id="spinner-usage"
        title="사용 기준"
        description="Spinner는 완료까지 걸리는 시간을 알 수 없는 작업이 진행 중임을 알립니다."
      >
        <ul className="site-stack">
          <li>진행률을 알 수 있는 작업은 Progress, 불러올 콘텐츠의 배치를 미리 보여 줄 수 있으면 Skeleton을 사용합니다.</li>
          <li>버튼을 눌러 시작한 작업에는 Button의 loading을 사용할 수 있습니다. 처리 중에는 버튼을 비활성화하고 스피너를 표시하며, 끝나면 버튼에 포커스를 돌려줍니다.</li>
          <li>Spinner는 status 역할입니다. 옆에 작업 문구를 함께 표시하면 Spinner에 aria-hidden을 지정하고 문구를 감싼 요소에 role="status"를 둡니다.</li>
        </ul>
      </Section>
      <APIReference />
    </>
  );
}

const variantCode = `import { Spinner } from "@idenflu/idf-ui-react";

<Spinner variant="ring" label="기본 링 로딩 중" />
<Spinner variant="dual" label="듀얼 링 로딩 중" />
<Spinner variant="dots" label="도트 로딩 중" />
<Spinner variant="bars" label="막대 로딩 중" />`;

const sizeCode = `import { Spinner } from "@idenflu/idf-ui-react";

<Spinner size="sm" label="SM 로딩 중" />
<Spinner size="md" label="MD 로딩 중" />
<Spinner size="lg" label="LG 로딩 중" />`;

export const usage = `import { Box, Button, Spinner } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function SpinnerExample() {
  return <Box display="grid" gap="var(--space-04)">
    <Box display="flex" alignItems="center" gap="var(--space-02)" role="status">
      <Spinner size="sm" color="primary" aria-hidden="true" />
      불러오는 중
    </Box>
    <Box display="flex" alignItems="center" gap="var(--space-02)" role="status">
      <Spinner size="sm" color="neutral" variant="ring" aria-hidden="true" />
      동기화 중
    </Box>
    <Box
      display="flex"
      alignItems="center"
      gap="var(--space-02)"
      padding="var(--space-05)"
      backgroundColor="var(--surface-inverse)"
      color="var(--text-on-color)"
      role="status"
    >
      <Spinner size="sm" color="inverse" variant="bars" aria-hidden="true" />
      불러오는 중
    </Box>
    <Box display="flex" flexWrap="wrap" gap="var(--space-02)">
      <Button variant="outline" disabled>
        <Spinner size="sm" color="neutral" aria-hidden="true" /> 불러오는 중
      </Button>
      <Button disabled>
        <Spinner size="sm" color="neutral" variant="bars" aria-hidden="true" /> 저장 중
      </Button>
    </Box>
  </Box>;
}`;
