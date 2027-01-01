import { useState } from "react";
import { Box, Segmented, Spinner, type SpinnerProps } from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const variants = [
  { value: "ring", label: "링" },
  { value: "dual", label: "듀얼 링" },
  { value: "dots", label: "도트" },
  { value: "bars", label: "막대" },
] as const;

export function SpinnerVariantDemo() {
  const [variant, setVariant] = useState<SpinnerProps["variant"]>("ring");
  return (
    <Section
      id="spinner-variant"
      numbered={false}
      title="모양을 값으로 선택"
      description="설정값에 따라 모양이 달라지는 화면에서는 Spinner의 variant를 사용합니다. 모양을 바꿔도 같은 요소를 유지합니다. thickness와 track은 ring과 dual에만 적용됩니다."
    >
      <ExampleFrame language="tsx" label="스피너 모양 선택 코드" code={variantSelectionCode}>
        <div className="site-example">
          <Box display="grid" justifyItems="start" gap="var(--ids-space-04)">
            <Segmented
              label="스피너 모양"
              value={variant}
              options={variants}
              onValueChange={(next) => setVariant(next as SpinnerProps["variant"])}
            />
            <Spinner variant={variant} size="lg" label="설정한 모양으로 로딩 중" />
          </Box>
        </div>
      </ExampleFrame>
    </Section>
  );
}

export const variantSelectionCode = `import { useState } from 'react';
import { Box, Segmented, Spinner, type SpinnerProps } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

const variants = [
  { value: 'ring', label: '링' },
  { value: 'dual', label: '듀얼 링' },
  { value: 'dots', label: '도트' },
  { value: 'bars', label: '막대' },
] as const;

export function SpinnerVariantExample() {
  const [variant, setVariant] = useState<SpinnerProps['variant']>('ring');
  return (
    <Box display="grid" justifyItems="start" gap="var(--ids-space-04)">
      <Segmented
        label="스피너 모양"
        value={variant}
        options={variants}
        onValueChange={(next) => setVariant(next as SpinnerProps['variant'])}
      />
      <Spinner variant={variant} size="lg" label="설정한 모양으로 로딩 중" />
    </Box>
  );
}`;
