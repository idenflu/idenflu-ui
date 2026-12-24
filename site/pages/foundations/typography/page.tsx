import * as React from "react";
import { TypographyWhen, TypographyFoundationSections } from "./foundation-sections";
import { Box, Caption, Grid, Heading, Text, TextField } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { usePreferences } from "../../../controls";
import { tokenNumber } from "../foundation-parts";
import { typeRoles } from "./type-roles";

type RoleName = (typeof typeRoles)[number]["name"];

// The samples are the package components, so the scale shows what an app renders.
const samples: Record<RoleName, { weight: string; sample: React.ReactNode }> = {
  "Page title": { weight: "Semibold", sample: <Heading as="h3" size="lg">Form follows function.</Heading> },
  Heading: { weight: "Semibold", sample: <Heading as="h3">명확한 구조, 일관된 경험.</Heading> },
  Title: { weight: "Semibold", sample: <Heading as="h3" size="sm">디자인 시스템 개편</Heading> },
  Body: {
    weight: "Regular",
    sample: <Text as="p">필요한 정보가 자연스럽게 읽히도록 간결한 문장과 여유 있는 행간을 사용합니다.</Text>,
  },
  Caption: { weight: "Regular", sample: <Caption as="p">보조 설명과 상태 정보를 전달하는 작은 텍스트입니다.</Caption> },
};

export function TypographyDemos() {
  const { fontFamily } = usePreferences();
  const typeface =
    window.IdenfluPreferences.fonts.find((font) => font.value === fontFamily)
      ?.label ?? "Pretendard";
  return (
    <>
      <TypographyWhen />
      <Section
        title="Typeface"
        description="Pretendard가 기본 글꼴입니다. 화면 조정에서 Wanted Sans를 선택해 한글·영문·숫자의 표현을 비교할 수 있습니다."
      >
        <Grid
          container
          columns={{ xs: 1, sm: 2 }}
          rowGap={24}
          columnGap={32}
          alignItems="start"
          className="site-field-grid"
        >
          <div className="site-example site-stack">
            <p className="type-specimen" aria-hidden="true">
              Aa
            </p>
            <strong className="type-name">{typeface}</strong>
            <p className="site-caption">간결한 인터페이스의 기준</p>
          </div>
          <div className="site-example site-stack">
            <h3 className="site-example-title">한글·영문·숫자</h3>
            <p>일관된 경험을 만드는 디자인 시스템</p>
            <p lang="en">A precise foundation for everyday interfaces.</p>
            <p>프로젝트 UI · 2026.11.02 · 12,500원</p>
            <p className="site-caption">
              문자 종류가 섞인 문장에서도 같은 서체와 행간을 유지합니다.
            </p>
          </div>
        </Grid>
      </Section>
      <Section
        title="Type scale"
        description="글자 크기 / 행간(px) · 굵기 순서이며 수치는 기본 설정 기준입니다. 화면 조정에서 글자 크기와 행간을 바꾸면 아래 예시에도 반영됩니다."
      >
        <div className="site-stack">
          {typeRoles.map(({ name, size, line }) => (
            <div className="site-example site-stack" key={name} data-type-sample={name}>
              <span className="site-caption">
                {name} · {tokenNumber(size)} / {tokenNumber(line)} · {samples[name].weight}
              </span>
              {samples[name].sample}
            </div>
          ))}
        </div>
      </Section>
      <Section
        title="굵기"
        description="본문은 Regular, 라벨은 Medium, 제목과 strong 강조는 Semibold를 기본으로 사용합니다."
      >
        <Grid
          container
          columns={{ xs: 1, sm: 2 }}
          rowGap={24}
          columnGap={32}
          alignItems="start"
          className="site-field-grid"
        >
          {(
            [
              { name: "Regular", value: 400, weight: "regular" },
              { name: "Medium", value: 500, weight: "medium" },
              { name: "Semibold", value: 600, weight: "semibold" },
              { name: "Bold", value: 700, weight: "bold" },
            ] as const
          ).map((item) => (
            <div
              key={item.name}
              className="site-example site-stack"
            >
              <span className="site-caption">
                {item.name} · {item.value}
              </span>
              <Text as="p" weight={item.weight}>
                디자인 시스템 · Design system
              </Text>
            </div>
          ))}
        </Grid>
      </Section>
      <Section
        title="타이포그래피 사용 예시"
        description="제목, 본문과 보조 설명에 역할에 맞는 크기와 굵기를 적용합니다. 화면 조정 값도 예시에 반영됩니다."
      >
        <Grid
          container
          columns={{ xs: 1, sm: 2 }}
          rowGap={24}
          columnGap={32}
          alignItems="start"
          className="site-field-grid"
        >
          <div className="site-example">
            <h3 className="site-example-title">페이지 제목과 설명</h3>
            <p className="site-caption">
              제목은 Page title, 설명은 Body, 부가 정보는 Caption을 사용합니다.
            </p>
            <Box display="grid" gap="var(--ids-space-02)">
              <Heading as="h4" size="lg">프로젝트 설정</Heading>
              <Text as="p">팀과 함께 작업할 프로젝트 정보를 관리합니다.</Text>
              <Caption as="p">마지막 수정 · 2026.11.02</Caption>
            </Box>
          </div>
          <div className="site-example">
            <h3 className="site-example-title">
              입력 라벨과 보조 설명
            </h3>
            <p className="site-caption">
              입력 라벨은 Medium으로 구분하고, 보조 설명은 Caption으로
              표시합니다.
            </p>
            <TextField
              label="프로젝트 이름"
              defaultValue="디자인 시스템"
              helperText="팀원이 알아보기 쉬운 이름을 입력해주세요."
            />
          </div>
        </Grid>
      </Section>
      <TypographyFoundationSections />
    </>
  );
}

export const usage = `import { Box, Caption, Heading, Text, TextField } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

// size는 글자 크기만 정합니다. 제목 단계는 페이지 구조에 맞춰 as로 지정합니다.
export function TypographyExample() {
  return (
    <Box display="grid" gap="var(--ids-space-02)">
      <Heading as="h1" size="lg">프로젝트 설정</Heading>
      <Text as="p">팀과 함께 작업할 프로젝트 정보를 관리합니다.</Text>
      <Caption as="p">마지막 수정 · 2026.11.02</Caption>
      <TextField label="프로젝트 이름" defaultValue="디자인 시스템"
        helperText="팀원이 알아보기 쉬운 이름을 입력해주세요." />
    </Box>
  );
}`;
