import { Box, Caption, Heading, Text, type CaptionProps, type HeadingProps, type TextProps } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import {
  PropsPlayground,
  jsxAttributes,
  type PlaygroundControl,
} from "../../../components/PropsPlayground";

/*
 * Each example fills the preview, so its width is the one the handle shows. The grid also
 * gives a span the full width, which align needs.
 */

/** The options Heading, Text and Caption share. */
type CommonValues = {
  color: NonNullable<HeadingProps["color"]>;
  /** An omitted align follows the surrounding text. */
  align: "inherit" | NonNullable<HeadingProps["align"]>;
  truncate: boolean;
  lineClamp: "none" | "2" | "3";
  tabularNums: boolean;
};

const commonDefaults: CommonValues = {
  color: "default",
  align: "inherit",
  truncate: false,
  lineClamp: "none",
  tabularNums: false,
};

const commonControls = [
  { name: "color", options: [{ value: "default" }, { value: "secondary" }, { value: "accent" }, { value: "danger" }] },
  { name: "align", options: [{ value: "inherit", label: "상속" }, { value: "start" }, { value: "center" }, { value: "end" }] },
  { name: "truncate" },
  { name: "lineClamp", options: [{ value: "none", label: "없음" }, { value: "2" }, { value: "3" }] },
  { name: "tabularNums" },
] as const satisfies readonly PlaygroundControl<CommonValues>[];

function commonProps(values: CommonValues, defaults: CommonValues) {
  return {
    color: values.color === defaults.color ? undefined : values.color,
    align: values.align === "inherit" ? undefined : values.align,
    truncate: values.truncate || undefined,
    lineClamp: values.lineClamp === "none" ? undefined : Number(values.lineClamp),
    tabularNums: values.tabularNums || undefined,
  };
}

// Lines are kept apart so the generator is not read as one copied module of this page.
function exampleCode(name: string, attributes: string, text: string) {
  return [
    `import { Box, ${name} } from '@idenflu/idf-ui-react';`,
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    `export function ${name}Example() {`,
    "  return (",
    '    <Box display="grid" width="100%">',
    `      <${name}${attributes}>${text}</${name}>`,
    "    </Box>",
    "  );",
    "}",
  ].join("\n");
}

export type HeadingPlaygroundValues = CommonValues & {
  as: NonNullable<HeadingProps["as"]>;
  size: NonNullable<HeadingProps["size"]>;
};

// The public defaults of Heading.
export const headingPlaygroundDefaults: HeadingPlaygroundValues = { as: "h2", size: "md", ...commonDefaults };

export const headingPlaygroundControls: readonly PlaygroundControl<HeadingPlaygroundValues>[] = [
  { name: "as", options: [{ value: "h1" }, { value: "h2" }, { value: "h3" }, { value: "h4" }, { value: "h5" }, { value: "h6" }] },
  { name: "size", options: [{ value: "sm" }, { value: "md" }, { value: "lg" }] },
  ...commonControls,
];

const headingText = "2026년 4분기 지역별 매출과 거래처 정산 현황을 비교하고 다음 분기 목표와 담당자별 실행 계획을 정하는 운영 보고서";

export function headingPlaygroundProps(values: HeadingPlaygroundValues) {
  return {
    as: values.as === headingPlaygroundDefaults.as ? undefined : values.as,
    size: values.size === headingPlaygroundDefaults.size ? undefined : values.size,
    ...commonProps(values, headingPlaygroundDefaults),
  };
}

export function HeadingPlaygroundExample({ values }: { values: HeadingPlaygroundValues }) {
  return (
    <Box display="grid" width="100%">
      <Heading {...headingPlaygroundProps(values)}>{headingText}</Heading>
    </Box>
  );
}

export function headingPlaygroundCode(values: HeadingPlaygroundValues) {
  return exampleCode("Heading", jsxAttributes(headingPlaygroundProps(values)), headingText);
}

export function HeadingPlaygroundDemos() {
  return (
    <Section
      id="heading-playground"
      numbered={false}
      title="Heading 조합 편집기"
      description="as로 제목 단계를, size로 보이는 크기를 따로 바꿉니다. truncate와 lineClamp를 함께 지정하면 lineClamp를 적용합니다. 미리보기 너비를 줄이면 줄바꿈과 말줄임을 확인할 수 있습니다."
    >
      <PropsPlayground
        label="Heading"
        controls={headingPlaygroundControls}
        defaults={headingPlaygroundDefaults}
        code={headingPlaygroundCode}
      >
        {(values) => <HeadingPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

export type TextPlaygroundValues = CommonValues & {
  as: NonNullable<TextProps["as"]>;
  /** An omitted weight is regular, or semibold for strong. */
  weight: "auto" | NonNullable<TextProps["weight"]>;
};

// The public defaults of Text.
export const textPlaygroundDefaults: TextPlaygroundValues = { as: "span", weight: "auto", ...commonDefaults };

export const textPlaygroundControls: readonly PlaygroundControl<TextPlaygroundValues>[] = [
  { name: "as", options: [{ value: "span" }, { value: "p" }, { value: "strong" }, { value: "em" }] },
  {
    name: "weight",
    options: [
      { value: "auto", label: "자동" },
      { value: "regular" },
      { value: "medium" },
      { value: "semibold" },
      { value: "bold" },
    ],
  },
  ...commonControls,
];

const bodyText =
  "12월 정산 금액은 1,284,500,000원입니다. 공급사 28곳의 세금계산서를 확인한 뒤 12월 31일까지 승인하면 다음 영업일에 지급합니다. 기한 안에 승인하지 않은 금액은 다음 달 정산으로 넘어가며, 담당자에게 안내 메일을 보냅니다.";

export function textPlaygroundProps(values: TextPlaygroundValues) {
  return {
    as: values.as === textPlaygroundDefaults.as ? undefined : values.as,
    weight: values.weight === "auto" ? undefined : values.weight,
    ...commonProps(values, textPlaygroundDefaults),
  };
}

export function TextPlaygroundExample({ values }: { values: TextPlaygroundValues }) {
  return (
    <Box display="grid" width="100%">
      <Text {...textPlaygroundProps(values)}>{bodyText}</Text>
    </Box>
  );
}

export function textPlaygroundCode(values: TextPlaygroundValues) {
  return exampleCode("Text", jsxAttributes(textPlaygroundProps(values)), bodyText);
}

export function TextPlaygroundDemos() {
  return (
    <Section
      id="text-playground"
      numbered={false}
      title="Text 조합 편집기"
      description="태그와 굵기, 색을 바꿉니다. weight가 자동이면 regular로 표시하고, as가 strong일 때만 semibold로 표시합니다."
    >
      <PropsPlayground
        label="Text"
        controls={textPlaygroundControls}
        defaults={textPlaygroundDefaults}
        code={textPlaygroundCode}
      >
        {(values) => <TextPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}

export type CaptionPlaygroundValues = CommonValues & { as: NonNullable<CaptionProps["as"]> };

// The public defaults of Caption, whose color is secondary.
export const captionPlaygroundDefaults: CaptionPlaygroundValues = { as: "span", ...commonDefaults, color: "secondary" };

export const captionPlaygroundControls: readonly PlaygroundControl<CaptionPlaygroundValues>[] = [
  { name: "as", options: [{ value: "span" }, { value: "p" }, { value: "small" }] },
  ...commonControls,
];

const captionText =
  "2026년 12월 23일 09:30 기준입니다. 확정하지 않은 금액 11,111,100원과 반품 88건은 합계에서 제외했으며, 승인 상태가 바뀌면 10분 안에 다시 계산합니다. 환율은 전날 고시한 마지막 값을 사용하고, 공휴일에는 직전 영업일 값을 적용합니다.";

export function captionPlaygroundProps(values: CaptionPlaygroundValues) {
  return {
    as: values.as === captionPlaygroundDefaults.as ? undefined : values.as,
    ...commonProps(values, captionPlaygroundDefaults),
  };
}

export function CaptionPlaygroundExample({ values }: { values: CaptionPlaygroundValues }) {
  return (
    <Box display="grid" width="100%">
      <Caption {...captionPlaygroundProps(values)}>{captionText}</Caption>
    </Box>
  );
}

export function captionPlaygroundCode(values: CaptionPlaygroundValues) {
  return exampleCode("Caption", jsxAttributes(captionPlaygroundProps(values)), captionText);
}

export function CaptionPlaygroundDemos() {
  return (
    <Section
      id="caption-playground"
      numbered={false}
      title="Caption 조합 편집기"
      description="보조 설명의 태그와 색, 정렬, 줄 수를 바꿉니다. 색의 기본값은 secondary입니다."
    >
      <PropsPlayground
        label="Caption"
        controls={captionPlaygroundControls}
        defaults={captionPlaygroundDefaults}
        code={captionPlaygroundCode}
      >
        {(values) => <CaptionPlaygroundExample values={values} />}
      </PropsPlayground>
    </Section>
  );
}
