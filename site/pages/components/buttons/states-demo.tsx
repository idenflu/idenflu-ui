import {
  Button,
  IconButton,
  type ButtonVariant,
} from "@idenflu/idf-ui-react";
import { SaveIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { ExampleMatrix } from "../../../components/ExampleMatrix";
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
      description="variant마다 기본, 비활성, 처리 중, 비활성 아이콘 버튼을 비교합니다. 기본 버튼에 마우스를 올리거나 눌러 보세요. Tab으로 이동하면 포커스 링이 표시되고 비활성·처리 중 버튼은 건너뜁니다."
    >
      <ExampleFrame
        layout="table"
        label="상태 코드"
        language="tsx"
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
      >
        <ExampleMatrix
          label="Button variant별 상태"
          corner="variant"
          columns={["기본", "비활성", "처리 중", "비활성 아이콘"]}
          rows={variants.map(({ value, label }) => ({
            name: value,
            attributes: { "data-button-variant": value },
            cells: [
              <Button variant={value} onClick={() => console.log(`${label} 버튼을 실행했습니다.`)}>
                저장
              </Button>,
              <Button variant={value} disabled onClick={() => console.log("비활성 버튼은 실행되지 않습니다.")}>
                저장
              </Button>,
              <Button variant={value} loading onClick={() => console.log("처리 중 버튼은 실행되지 않습니다.")}>
                저장
              </Button>,
              <IconButton
                variant={value}
                color="primary"
                label="저장"
                disabled
                tooltip={false}
                onClick={() => console.log("비활성 버튼은 실행되지 않습니다.")}
              >
                <SaveIcon />
              </IconButton>,
            ],
          }))}
        />
      </ExampleFrame>
      <ul aria-label="마우스를 올리거나 누를 때">
        {variants.map(({ value, description }) => (
          <li key={value}><code>{value}</code>: {description}</li>
        ))}
      </ul>
      <ButtonLoadingDemos />
    </Section>
  );
};
