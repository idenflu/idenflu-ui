import { Box, DescriptionList, DescriptionListItem } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";

export type DescriptionListPlaygroundValues = {
  labelPosition: "top" | "left";
  columns: "1" | "2" | "3" | "4";
  fullWidth: boolean;
  emptyValue: "default" | "text";
};

export const descriptionListPlaygroundDefaults: DescriptionListPlaygroundValues = {
  labelPosition: "top",
  columns: "1",
  fullWidth: false,
  emptyValue: "default",
};

export const descriptionListPlaygroundControls: readonly PlaygroundControl<DescriptionListPlaygroundValues>[] = [
  { name: "labelPosition", options: [{ value: "top" }, { value: "left" }] },
  { name: "columns", options: [{ value: "1" }, { value: "2" }, { value: "3" }, { value: "4" }] },
  { name: "emptyValue", options: [{ value: "default", label: "기본 표시" }, { value: "text", label: "미등록" }] },
  { name: "fullWidth", label: "주소에 fullWidth" },
];

export function descriptionListPlaygroundProps(values: DescriptionListPlaygroundValues) {
  return {
    labelPosition: values.labelPosition === "top" ? undefined : values.labelPosition,
    columns: values.columns === "1" ? undefined : Number(values.columns),
    emptyValue: values.emptyValue === "default" ? undefined : "미등록",
  };
}

export function DescriptionListPlaygroundExample({ values }: { values: DescriptionListPlaygroundValues }) {
  return (
    <Box width="100%">
      <DescriptionList aria-label="거래처 정보" {...descriptionListPlaygroundProps(values)}>
        <DescriptionListItem label="거래처">한빛물류</DescriptionListItem>
        <DescriptionListItem label="담당자">이서준</DescriptionListItem>
        <DescriptionListItem label="전화번호" />
        <DescriptionListItem label="주소" fullWidth={values.fullWidth || undefined}>
          경기도 이천시 마장면 물류단지로 120, 3동 2층
        </DescriptionListItem>
      </DescriptionList>
    </Box>
  );
}

// Lines are kept apart so the generator is not read as one copied module of this page.
export function descriptionListPlaygroundCode(values: DescriptionListPlaygroundValues) {
  return [
    "import { Box, DescriptionList, DescriptionListItem } from '@idenflu/idf-ui-react';",
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "export function DescriptionListExample() {",
    "  return (",
    '    <Box width="100%">',
    `      <DescriptionList aria-label="거래처 정보"${jsxAttributes(descriptionListPlaygroundProps(values))}>`,
    '        <DescriptionListItem label="거래처">한빛물류</DescriptionListItem>',
    '        <DescriptionListItem label="담당자">이서준</DescriptionListItem>',
    '        <DescriptionListItem label="전화번호" />',
    `        <DescriptionListItem label="주소"${jsxAttributes({ fullWidth: values.fullWidth || undefined })}>`,
    "          경기도 이천시 마장면 물류단지로 120, 3동 2층",
    "        </DescriptionListItem>",
    "      </DescriptionList>",
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export function DescriptionListPlaygroundDemos() {
  return (
    <Section
      id="description-list-playground"
      numbered={false}
      title="조합 편집기"
      description="이름의 위치와 한 줄의 항목 수를 바꿉니다. 미리보기 너비를 줄이면 항목 수가 줄고, 왼쪽에 둔 이름은 값 위로 올라갑니다."
    >
      <PropsPlayground
        label="DescriptionList"
        controls={descriptionListPlaygroundControls}
        defaults={descriptionListPlaygroundDefaults}
        code={descriptionListPlaygroundCode}
      >
        {(values) => <DescriptionListPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
