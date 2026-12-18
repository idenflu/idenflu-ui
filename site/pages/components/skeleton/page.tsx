import { ExampleSource } from "../../../components/ExampleSource";
import { Grid, Skeleton } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";

export function SkeletonDemos() {
  return (
    <>
      <Section title="스켈레톤 카드">
        <div
          className="skeleton-card"
          role="status"
          aria-label="콘텐츠를 불러오는 중"
        >
          <Skeleton variant="circular" width={44} height={44} />
          <div style={{ display: "grid", gap: 14 }}>
            <Skeleton width="42%" height={14} />
            <Skeleton width="100%" height={10} />
            <Skeleton width="72%" height={10} />
          </div>
        </div>
        <ExampleSource id="doc-components-skeleton-section-4" code={usage} />
      </Section>
      <Section title="모양">
        <Grid columns={{ base: 1, sm: 3 }} gap={24}>
          {(["rectangular", "circular", "rounded"] as const).map((variant) => (
            <div
              className="site-example site-stack"
              key={variant}
            >
              <h3 className="site-example-title">{variant}</h3>
              <Skeleton
                variant={variant}
                width={44}
                height={44}
                animation={false}
              />
            </div>
          ))}
        </Grid>
      </Section>
      <Section title="애니메이션">
        <Grid columns={{ base: 1, sm: 3 }} gap={24}>
          {(["pulse", "wave", false] as const).map((animation) => (
            <div
              className="site-example site-stack"
              key={String(animation)}
            >
              <h3 className="site-example-title">
                {String(animation)}
              </h3>
              <Skeleton
                variant="rounded"
                width="100%"
                height={24}
                animation={animation}
              />
            </div>
          ))}
        </Grid>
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
      <Skeleton variant="circular" width={44} height={44} />
      <div style={{ display: 'grid', gap: 14 }}>
        <Skeleton width="42%" height={14} />
        <Skeleton width="100%" height={10} />
        <Skeleton width="72%" height={10} />
      </div>
    </div>
  );
}`;
