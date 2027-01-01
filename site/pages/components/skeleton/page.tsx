import { ExampleSource } from "../../../components/ExampleSource";
import { Grid, Skeleton } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";

export function SkeletonDemos() {
  return (
    <>
      <Section title="스켈레톤 카드">
        <ExampleSource id="doc-components-skeleton-section-4" code={usage}>
          <div
            className="skeleton-card"
            role="status"
            aria-label="콘텐츠를 불러오는 중"
          >
            <Skeleton shape="circle" width={44} height={44} />
            <div style={{ display: "grid", gap: 14 }}>
              <Skeleton width="42%" height={14} />
              <Skeleton width="100%" height={10} />
              <Skeleton width="72%" height={10} />
            </div>
          </div>
        </ExampleSource>
      </Section>
      <Section
        id="skeleton-usage"
        numbered={false}
        title="사용 기준"
        description="Skeleton은 불러올 콘텐츠의 배치를 미리 보여 주는 자리 표시입니다."
      >
        <ul className="site-stack">
          <li>카드, 목록처럼 불러올 콘텐츠의 모양을 알 수 있을 때 사용합니다. 실제 콘텐츠와 비슷한 크기와 모양으로 배치합니다.</li>
          <li>배치를 예상할 수 없거나 짧은 대기는 <a className="foundation-token-link" href="#/components/spinner">Spinner</a>, 진행률을 알 수 있는 작업은 <a className="foundation-token-link" href="#/components/progress">Progress</a>를 사용합니다.</li>
          <li>지표 카드의 자리를 유지하며 조회하는 화면은 <a className="foundation-token-link" href="#/patterns/dashboard">대시보드</a>에서 확인합니다.</li>
          <li>Skeleton은 보조 기술에서 숨겨집니다. 감싼 영역에 role="status"와 aria-label을 지정해 불러오는 중임을 알립니다.</li>
          <li>로딩, 오류, 빈 목록 상태를 함께 전환해야 하면 DataState를 사용합니다.</li>
        </ul>
      </Section>
      <Section title="모양">
        <ExampleFrame language="tsx" label="스켈레톤 모양 코드" code={shapeCode}>
          <Grid container columns={{ xs: 1, md: 3 }} gap={24}>
            {(["square", "rounded", "circle"] as const).map((shape) => (
              <div
                className="site-example site-stack"
                key={shape}
              >
                <h3 className="site-example-title">{shape}</h3>
                <Skeleton
                  shape={shape}
                  width={44}
                  height={44}
                  animation={false}
                />
              </div>
            ))}
          </Grid>
        </ExampleFrame>
      </Section>
      <Section title="애니메이션">
        <ExampleFrame language="tsx" label="스켈레톤 애니메이션 코드" code={animationCode}>
          <Grid container columns={{ xs: 1, md: 3 }} gap={24}>
            {(["pulse", "wave", false] as const).map((animation) => (
              <div
                className="site-example site-stack"
                key={String(animation)}
              >
                <h3 className="site-example-title">
                  {String(animation)}
                </h3>
                <Skeleton
                  shape="rounded"
                  width="100%"
                  height={24}
                  animation={animation}
                />
              </div>
            ))}
          </Grid>
        </ExampleFrame>
      </Section>
      <APIReference />
    </>
  );
}

export const usage = `import { Skeleton } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function SkeletonExample() {
  return (
    <div
      role="status"
      aria-label="콘텐츠를 불러오는 중"
      style={{ display: 'grid', gridTemplateColumns: '44px 1fr', gap: 16 }}
    >
      <Skeleton shape="circle" width={44} height={44} />
      <div style={{ display: 'grid', gap: 14 }}>
        <Skeleton width="42%" height={14} />
        <Skeleton width="100%" height={10} />
        <Skeleton width="72%" height={10} />
      </div>
    </div>
  );
}`;

const shapeCode = `import { Skeleton } from "@idenflu/idf-ui-react";

<Skeleton shape="square" width={44} height={44} animation={false} />
<Skeleton shape="rounded" width={44} height={44} animation={false} />
<Skeleton shape="circle" width={44} height={44} animation={false} />`;

const animationCode = `import { Skeleton } from "@idenflu/idf-ui-react";

<Skeleton shape="rounded" width="100%" height={24} animation="pulse" />
<Skeleton shape="rounded" width="100%" height={24} animation="wave" />
<Skeleton shape="rounded" width="100%" height={24} animation={false} />`;
