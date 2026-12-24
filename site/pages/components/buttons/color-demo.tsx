import {
  Box,
  Button,
  CodeBlock,
  type ButtonColor,
  type ButtonVariant,
} from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";

const variants = [
  "default",
  "soft",
  "outline",
  "ghost",
] as const satisfies readonly ButtonVariant[];

// Each column keeps one label so a row compares only the variant.
const colors = [
  { color: "primary", label: "저장" },
  { color: "secondary", label: "취소" },
  { color: "danger", label: "삭제" },
] as const satisfies readonly { color: ButtonColor; label: string }[];

const headerCell = {
  padding: "var(--ids-space-02)",
  color: "var(--ids-text-secondary)",
  fontSize: "var(--ids-font-size-caption)",
  fontWeight: "var(--ids-font-weight-medium)",
  textAlign: "start",
} as const;

const buttonCell = { padding: "var(--ids-space-02)" } as const;

export const ButtonColorDemos = () => {
  return (
    <Section
      id="button-appearance"
      title="외형과 색상"
      description="color는 색상 계열을, variant는 강조 강도를 정합니다. 같은 열은 문구가 같아 외형만 비교할 수 있습니다. soft는 옅은 배경을 유지해 채운 버튼 옆의 다음 동작을 찾기 쉽게 합니다. secondary는 기본형의 배경이 이미 옅어 soft도 모양이 같습니다. 선택된 행처럼 --ids-surface-selected를 칠한 영역에서는 soft의 배경이 묻히므로 outline을 사용합니다. 버튼에 마우스를 올리거나 누르면 호버와 눌림도 같은 색상 계열로 표시합니다. secondary outline의 테두리는 같은 배경에 놓인 입력창과 같은 색입니다."
    >
      {/* Narrow screens scroll the comparison instead of squeezing its buttons. */}
      <Box overflowX="auto" maxWidth="100%">
        <Box
          as="table"
          aria-label="Button variant와 color 조합"
          style={{ borderCollapse: "collapse" }}
        >
          <thead>
            <tr>
              <th scope="col" style={headerCell}>
                variant
              </th>
              {colors.map(({ color }) => (
                <th key={color} scope="col" style={headerCell}>
                  {color}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {variants.map((variant) => (
              <tr key={variant} data-button-variant={variant}>
                <th scope="row" style={headerCell}>
                  {variant}
                </th>
                {colors.map(({ color, label }) => (
                  <td key={color} style={buttonCell}>
                    <Button
                      variant={variant}
                      color={color}
                      data-button-color={color}
                      onClick={() =>
                        console.log(`${variant} ${color} 버튼을 눌렀습니다.`)
                      }
                    >
                      {label}
                    </Button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <CodeBlock aria-label="외형과 색상 코드"
        code={`<Button>저장</Button>
<Button color="secondary">취소</Button>
<Button color="danger">삭제</Button>

<Button variant="soft">저장</Button>
<Button variant="soft" color="secondary">취소</Button>
<Button variant="soft" color="danger">삭제</Button>

<Button variant="outline">저장</Button>
<Button variant="outline" color="secondary">취소</Button>
<Button variant="outline" color="danger">삭제</Button>

<Button variant="ghost">저장</Button>
<Button variant="ghost" color="secondary">취소</Button>
<Button variant="ghost" color="danger">삭제</Button>`}
        language="jsx"
        copy
      />
    </Section>
  );
};
