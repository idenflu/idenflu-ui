import {
  Box,
  Button,
  CodeBlock,
  Grid,
  IconButton,
  type ButtonVariant,
} from "@idenflu/idf-ui-react";
import { SaveIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";
import { ButtonLoadingDemos } from "./loading-demo";

const variants = [
  { value: "default", label: "Default", description: "채운 배경의 밝기가 바뀝니다." },
  { value: "soft", label: "Soft", description: "옅은 배경이 단계적으로 진해집니다." },
  { value: "outline", label: "Outline", description: "테두리 안쪽에 옅은 배경이 나타납니다." },
  { value: "ghost", label: "Ghost", description: "테두리 없이 배경만 은은하게 나타납니다." },
] as const satisfies readonly {
  value: ButtonVariant;
  label: string;
  description: string;
}[];

export const ButtonStateDemos = () => {
  return (
    <Section
      id="button-states"
      title="상태"
      description="각 예제는 기본, 비활성, 처리 중, 비활성 아이콘 버튼 순서입니다. 첫 버튼에 마우스를 올리거나 눌러 보세요. Tab으로 이동하면 포커스 링이 표시되고 비활성·처리 중 버튼은 건너뜁니다."
    >
      {/* Fit columns to the document width so narrow screens stack the variants instead of squeezing their buttons. */}
      <Grid
        container
        columns={1}
        display="grid"
        gridTemplateColumns="repeat(auto-fit, minmax(min(100%, 256px), 1fr))"
        gap={16}
      >
        {variants.map(({ value, label, description }) => (
          <Box
            key={value}
            className="site-example"
            role="group"
            aria-label={`${label} 버튼 상태`}
            data-button-variant={value}
            display="flex"
            flexDirection="column"
            gap={16}
            border="1px solid var(--ids-border-subtle)"
          >
            <h3 className="site-example-title">{label}</h3>
            <Box display="flex" flexWrap="wrap" alignItems="center" gap={12}>
              <Button
                variant={value}
                onClick={() => console.log(`${label} 버튼을 실행했습니다.`)}
              >
                저장
              </Button>
              <Button
                variant={value}
                disabled
                onClick={() => console.log("비활성 버튼은 실행되지 않습니다.")}
              >
                저장
              </Button>
              <Button
                variant={value}
                loading
                onClick={() => console.log("처리 중 버튼은 실행되지 않습니다.")}
              >
                저장
              </Button>
              <IconButton
                variant={value}
                color="primary"
                label="저장"
                disabled
                tooltip={false}
                onClick={() => console.log("비활성 버튼은 실행되지 않습니다.")}
              >
                <SaveIcon />
              </IconButton>
            </Box>
            <p className="site-caption">{description}</p>
          </Box>
        ))}
      </Grid>
      <CodeBlock aria-label="상태 코드"
        code={`{(["default", "soft", "outline", "ghost"] as const).map((variant) => (
  <Box key={variant} display="flex" flexWrap="wrap" alignItems="center" gap={12}>
    <Button variant={variant}>저장</Button>
    <Button variant={variant} disabled>저장</Button>
    <Button variant={variant} loading>저장</Button>
    <IconButton variant={variant} color="primary" label="저장" disabled tooltip={false}>
      <SaveIcon />
    </IconButton>
  </Box>
))}`}
        language="tsx"
        copy
      />
      <ButtonLoadingDemos />
    </Section>
  );
};
