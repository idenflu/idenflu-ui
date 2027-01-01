import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@idenflu/idf-ui-react";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { tokenNumber } from "../../foundations/foundation-parts";
import { typeRoles } from "../../foundations/typography/type-roles";
import { TextAlignExample } from "./align.example";
import { APIReference } from "./api-reference";
import { CaptionExample } from "./caption.example";
import { SettlementTableExample } from "./content.example";
import { HeadingSizesExample } from "./heading.example";
import { TextOverflowExample } from "./overflow.example";
import { CaptionPlaygroundDemos, HeadingPlaygroundDemos, TextPlaygroundDemos } from "./playground-demo";
import { TextSemanticsExample } from "./semantics.example";
import { TextStylesExample } from "./text.example";

/** The component that shows each role; sizes and token names come from the shared role list. */
const roleComponents: Record<(typeof typeRoles)[number]["name"], string> = {
  "Page title": "Heading lg",
  Heading: "Heading md",
  Title: "Heading sm",
  Body: "Text",
  Caption: "Caption",
};

export function TypographyPage() {
  return (
    <>
      <Section
        id="heading-basic"
        title="Heading 크기"
        description="페이지 제목은 lg, 섹션 제목은 md, 작은 묶음의 제목은 sm으로 표시합니다. 제목 단계는 as로 따로 지정합니다."
      >
        <ExampleFrame language="tsx" label="Heading 크기 코드" code={sources["typography/heading"]}>
          <HeadingSizesExample />
        </ExampleFrame>
      </Section>
      <Section
        id="typography-usage"
        numbered={false}
        title="사용 기준"
        description="Heading, Text, Caption은 화면에 직접 배치하는 글자에 사용합니다. 제목과 설명이 이미 있는 컴포넌트에서는 전용 요소를 사용합니다."
      >
        <ul className="site-stack">
          <li>카드 안의 제목과 설명은 <a href="#/components/card">CardTitle과 CardDescription</a>을 사용합니다. 카드에 맞는 크기와 간격이 적용됩니다.</li>
          <li>대화상자와 드로어의 제목은 <a href="#/components/dialog">DialogTitle</a>과 <a href="#/components/drawer">DrawerTitle</a>을 사용합니다. Heading으로 바꾸면 창의 이름을 직접 연결해야 합니다.</li>
          <li>인라인 알림은 <a href="#/components/alert">AlertTitle과 AlertDescription</a>을 사용합니다.</li>
          <li>입력 필드의 도움말과 오류는 Caption 대신 <a href="#/components/text-fields">helperText와 error</a>로 전달해 입력과 연결합니다.</li>
          <li>글자 크기, 행간, 굵기 토큰은 <a href="#/foundations/typography">Typography</a> 문서에서 확인합니다.</li>
          <li><a href="#/customization?section=customization-typography-title">글자 역할별 크기와 행간</a>에서 앱 전체와 특정 영역에 적용할 CSS를 비교하고 복사할 수 있습니다.</li>
        </ul>
      </Section>
      <HeadingPlaygroundDemos />
      <Section
        id="text-basic"
        title="Text 굵기와 색"
        description="본문 크기로 문단과 문장 안의 글자를 표시합니다. 굵기와 색으로 중요도를 구분합니다. 한글은 띄어쓰기에서 줄을 바꾸고, 영역보다 긴 낱말만 중간에서 끊습니다."
      >
        <ExampleFrame language="tsx" label="Text 굵기와 색 코드" code={sources["typography/text"]}>
          <TextStylesExample />
        </ExampleFrame>
      </Section>
      <TextPlaygroundDemos />
      <Section
        id="caption-basic"
        title="Caption 보조 설명"
        description="파일 정보, 기준 시각처럼 본문을 보충하는 짧은 글을 작은 글자와 보조색으로 표시합니다."
      >
        <ExampleFrame language="tsx" label="Caption 보조 설명 코드" code={sources["typography/caption"]}>
          <CaptionExample />
        </ExampleFrame>
      </Section>
      <CaptionPlaygroundDemos />
      <Section
        id="typography-sizes"
        title="크기와 토큰"
        description="아래 크기는 기본 설정의 글자 크기와 행간입니다. 화면 조정이나 앱에서 --ids-font-size-base와 --ids-line-height-base를 바꾸면 함께 바뀝니다."
      >
        <Table scrollLabel="글자 크기와 토큰" style={{ minWidth: 560 }}>
          <TableHeader>
            <TableRow>
              <TableHeaderCell scope="col">컴포넌트</TableHeaderCell>
              <TableHeaderCell scope="col">기본 크기 / 행간</TableHeaderCell>
              <TableHeaderCell scope="col">글자 크기 토큰</TableHeaderCell>
              <TableHeaderCell scope="col">행간 토큰</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {typeRoles.map(({ name, size, line }) => (
              <TableRow key={name}>
                <TableHeaderCell scope="row">{roleComponents[name]}</TableHeaderCell>
                <TableCell>{tokenNumber(size)}px / {tokenNumber(line)}px</TableCell>
                <TableCell><code>{size}</code></TableCell>
                <TableCell><code>{line}</code></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
      <Section
        id="typography-align"
        title="정렬"
        description="align으로 글자를 정렬하고, 생략하면 바깥 요소의 정렬을 이어받습니다. 문장 안의 span은 글자만큼만 자리를 차지하므로 문단을 정렬할 때는 as에 p를 지정합니다."
      >
        <ExampleFrame language="tsx" label="정렬 코드" code={sources["typography/align"]}>
          <TextAlignExample />
        </ExampleFrame>
      </Section>
      <Section
        id="typography-content"
        title="한글·영문·금액"
        description="영문에는 lang을 지정해 스크린 리더가 영어로 읽게 합니다. 금액 열은 끝에 맞추고 tabularNums로 자릿수를 맞춥니다."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="한글·영문·금액 코드" code={sources["typography/content"]}>
          <SettlementTableExample />
        </ExampleFrame>
      </Section>
      <Section
        id="typography-overflow"
        title="한 줄과 여러 줄 말줄임"
        description="truncate는 한 줄, lineClamp는 지정한 줄 수까지 표시합니다. 가려진 내용을 봐야 하는 화면에서는 상세 화면이나 펼치기 버튼으로 전체 내용을 제공하세요."
      >
        <ExampleFrame language="tsx" maxHeight={480} label="말줄임 코드" code={sources["typography/overflow"]}>
          <TextOverflowExample />
        </ExampleFrame>
      </Section>
      <Section
        id="typography-semantics"
        title="태그와 의미"
        description="as는 스크린 리더와 문서 구조에 전달할 의미를, size와 weight는 보이는 모습을 정합니다. 아래 두 제목은 h3와 h4이지만 크기가 같습니다."
      >
        <ExampleFrame language="tsx" label="태그와 의미 코드" code={sources["typography/semantics"]}>
          <TextSemanticsExample />
        </ExampleFrame>
        <ul className="site-stack">
          <li>제목 단계는 h2 다음에 h3처럼 순서대로 사용합니다. 글자를 키우려고 단계를 바꾸지 말고 <code>size</code>를 바꿉니다.</li>
          <li>제목이 아닌 글자를 굵게 표시할 때는 Heading 대신 Text의 <code>weight</code>를 사용합니다.</li>
          <li>꼭 알아야 할 내용은 <code>strong</code>, 어조를 달리할 말은 <code>em</code>으로 표시합니다. 모양만 바꾸려면 기본 <code>span</code>을 사용합니다.</li>
        </ul>
      </Section>
      <APIReference />
    </>
  );
}
