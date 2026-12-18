import { CodeBlock, NovaSpinner, Spinner } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";

/** Spinner color → NovaSpinner variant contract used when Spinner variant="nova". */
const novaColors = [
  {
    color: "primary",
    variant: "brand",
    title: "Primary · 기본값",
    description: "color를 생략해도 적용됩니다. NOVA 브랜드 색(#266EE1)으로 세 면의 밝기를 바꿉니다.",
  },
  {
    color: "neutral",
    variant: "neutral",
    title: "Neutral",
    description: "보조 텍스트 색(--text-secondary) 한 가지로 세 면을 칠합니다.",
  },
  {
    color: "inverse",
    variant: "inverse",
    title: "Inverse",
    description: "반전 배경에서 --text-on-color를 사용하며 --spinner-inverse-color로 바꿀 수 있습니다.",
  },
] as const;

const novaColorExample = `import { NovaSpinner, Spinner } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function NovaSpinnerColorExample() {
  return <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 24 }}>
    {/* color를 생략하면 primary이며 NovaSpinner variant="brand"와 같습니다. */}
    <Spinner variant="nova" size="lg" label="브랜드 색으로 불러오는 중" />
    <Spinner variant="nova" size="lg" color="neutral" label="보조 색으로 불러오는 중" />
    <span style={{ display: 'inline-flex', padding: 12, background: 'var(--canvas-inverse)' }}>
      <Spinner variant="nova" size="lg" color="inverse" label="반전 배경에서 불러오는 중" />
    </span>
    {/* NovaSpinner를 직접 쓸 때는 variant로 같은 색을 지정합니다. */}
    <NovaSpinner size={32} variant="neutral" label="보조 색으로 준비하는 중" />
  </div>;
}`;

export function SpinnerNovaColorDemo() {
  return (
    <Section
      id="spinner-nova-colors"
      title="NOVA 변형의 색상"
      description='Spinner에 variant="nova"를 지정하면 color 값이 NovaSpinner의 variant로 전달됩니다. 같은 행의 두 스피너는 같은 색으로 표시됩니다.'
    >
      <div className="react-studio-sample-grid">
        {novaColors.map((item) => (
          <div
            key={item.color}
            data-nova-color={item.color}
            className="react-studio-example react-studio-stack"
          >
            <h3 className="react-studio-example-title">{item.title}</h3>
            <div
              className={`react-studio-row${item.color === "inverse" ? " react-studio-inverse" : ""}`}
            >
              <Spinner
                variant="nova"
                size="lg"
                color={item.color}
                label={`Spinner ${item.color} 색 NOVA 로딩 중`}
              />
              <NovaSpinner
                size={32}
                variant={item.variant}
                label={`NovaSpinner ${item.variant} 로딩 중`}
              />
            </div>
            <p className="react-studio-caption">
              <code>color="{item.color}"</code> → <code>variant="{item.variant}"</code>
            </p>
            <p className="react-studio-caption">{item.description}</p>
          </div>
        ))}
      </div>
      <p className="react-studio-caption">
        size는 sm 16px, md 24px, lg 32px의 NovaSpinner 크기로 바뀌고 label과 speed는 그대로 전달됩니다.
      </p>
      <CodeBlock code={novaColorExample} language="tsx" copy aria-label="NOVA 변형 색상 예시 코드" />
    </Section>
  );
}
