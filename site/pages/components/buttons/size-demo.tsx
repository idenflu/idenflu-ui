import { Box, Button, CodeBlock, type ButtonSize } from "@idenflu/idf-ui-react";
import { PlusIcon } from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";
import { ButtonFullWidthDemo } from "./full-width-demo";

const sizes = ["sm", "md", "lg"] as const satisfies readonly ButtonSize[];

export const ButtonSizeDemos = () => {
  return (
    <Section
      id="button-size"
      title="크기와 너비"
      description="같은 문구와 아이콘으로 sm·md·lg의 높이와 좌우 여백을 비교합니다. 같은 화면의 버튼과 입력 컨트롤에는 일관된 크기를 사용합니다. 기본 너비는 내용에 맞추고, fullWidth를 지정하면 컨테이너 너비를 채웁니다."
    >
      <Box display="flex" flexWrap="wrap" alignItems="end" gap={12}>
        {sizes.map((size) => (
          <Box
            key={size}
            display="grid"
            justifyItems="start"
            gap={4}
            data-button-size={size}
          >
            <Button
              size={size}
              onClick={() => console.log(`${size} 추가 버튼을 눌렀습니다.`)}
            >
              <PlusIcon />
              추가
            </Button>
            <span className="site-caption">{size}</span>
          </Box>
        ))}
      </Box>
      <CodeBlock aria-label="크기와 너비 코드"
        code={`<Button size="sm">
  <PlusIcon />
  추가
</Button>
<Button size="md">
  <PlusIcon />
  추가
</Button>
<Button size="lg">
  <PlusIcon />
  추가
</Button>`}
        language="jsx"
        copy
      />
      <ButtonFullWidthDemo />
    </Section>
  );
};
