import { ExampleSource } from "../../../components/ExampleSource";
import { Grid, Button, Spinner } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { NovaSpinnerDemos } from "./nova-spinner-demo";
import { SpinnerNovaColorDemo } from "./nova-color-demo";
import { APIReference } from "./api-reference";

export function SpinnerDemos() {
  return (
    <>
      <NovaSpinnerDemos />
      <Section
        title="스피너"
        description="완료까지 걸리는 시간을 알 수 없는 작업에 사용합니다."
      >
        <div className="react-studio-sample-grid">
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
              className="react-studio-example react-studio-stack"
              key={item.kind}
            >
              <div className="react-studio-row">
                <Spinner variant={item.kind} label={`${item.title} 로딩 중`} />
              </div>
              <h3 className="react-studio-example-title">{item.title}</h3>
              <p className="react-studio-caption">{item.description}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section title="사이즈" description="주변 요소의 크기에 맞춰 선택합니다.">
        <Grid
          columns={{ base: 1, sm: 3 }}
          gap={6}
          alignItems="start"
          className="react-studio-size-grid"
        >
          {(
            [
              { size: "sm", label: "SM", dimension: "16px" },
              { size: "md", label: "MD", dimension: "24px" },
              { size: "lg", label: "LG", dimension: "32px" },
            ] as const
          ).map((item) => (
            <div key={item.size} className="react-studio-example">
              <div className="react-studio-row">
                <Spinner size={item.size} label={`${item.label} 로딩 중`} />
                <strong>{item.label}</strong>
                <span className="react-studio-caption">{item.dimension}</span>
              </div>
            </div>
          ))}
        </Grid>
      </Section>
      <Section
        title="색상과 사용 예시"
        description="배경에 대비되는 색상을 사용하고 현재 작업을 짧은 문구로 설명합니다."
      >
        <div className="react-studio-sample-grid">
          <div className="react-studio-example react-studio-stack">
            <h3 className="react-studio-example-title">Primary</h3>
            <div className="react-studio-row" role="status">
              <Spinner size="sm" color="primary" aria-hidden="true" />
              불러오는 중
            </div>
          </div>
          <div className="react-studio-example react-studio-stack">
            <h3 className="react-studio-example-title">Neutral</h3>
            <div className="react-studio-row" role="status">
              <Spinner size="sm" color="neutral" variant="ring" aria-hidden="true" />
              동기화 중
            </div>
          </div>
          <div className="react-studio-example react-studio-stack react-studio-inverse">
            <h3 className="react-studio-example-title">Inverse</h3>
            <div className="react-studio-row" role="status">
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
      <SpinnerNovaColorDemo />
      <APIReference />
    </>
  );
}

export const usage = `import { Button, NovaSpinner, Spinner } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function SpinnerExample() {
  return <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24 }}>
    <Spinner size="sm" color="primary" variant="ring" label="목록을 불러오는 중" />
    <Spinner size="sm" color="neutral" variant="ring" label="동기화 중" />
    <span style={{ display: 'inline-flex', padding: 12, background: 'var(--canvas-inverse)' }}>
      <Spinner size="sm" color="inverse" variant="bars" label="반전 배경에서 불러오는 중" />
    </span>
    <Button disabled>
      <Spinner size="sm" color="neutral" variant="bars" aria-hidden="true" /> 저장 중
    </Button>
    <NovaSpinner size={64} label="프로젝트를 준비하는 중" />
    <NovaSpinner size={40} appearance="mark" variant="neutral" />
  </div>;
}`;
