import { TypographyWhen, TypographyFoundationSections } from "./foundation-sections";
import { Grid, TextField } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { usePreferences } from "../../../controls";

export function TypographyDemos() {
  const { fontFamily } = usePreferences();
  const typeface =
    window.IdenfluPreferences.fonts.find((font) => font.value === fontFamily)
      ?.label ?? "Pretendard";
  const scale = [
    {
      name: "Heading",
      metrics: "32 / 40 · Semibold",
      className: "sample-heading",
      text: "Form follows function.",
    },
    {
      name: "Section",
      metrics: "24 / 32 · Semibold",
      className: "sample-section",
      text: "명확한 구조, 일관된 경험.",
    },
    {
      name: "Body",
      metrics: "14 / 22 · Regular",
      className: "",
      text: "필요한 정보가 자연스럽게 읽히도록 간결한 문장과 여유 있는 행간을 사용합니다.",
    },
    {
      name: "Caption",
      metrics: "12 / 18 · Regular",
      className: "sample-caption",
      text: "보조 설명과 상태 정보를 전달하는 작은 텍스트입니다.",
    },
  ];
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
        description="수치는 기본 설정 기준입니다. 화면 조정에서 글자 크기와 행간을 바꾸면 아래 예시에도 반영됩니다."
      >
        <div className="site-stack">
          {scale.map((item) => (
            <div
              className="site-example site-stack"
              key={item.name}
            >
              <span className="site-caption">
                {item.name} · {item.metrics}
              </span>
              <p className={item.className || undefined}>{item.text}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section
        title="굵기"
        description="본문은 Regular, 강조는 Medium, 제목은 Semibold를 기본으로 사용합니다."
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
              { name: "Regular", weight: 400 },
              { name: "Medium", weight: 500 },
              { name: "Semibold", weight: 600 },
              { name: "Bold", weight: 700 },
            ] as const
          ).map((item) => (
            <div
              key={item.name}
              className="site-example site-stack"
            >
              <span className="site-caption">
                {item.name} · {item.weight}
              </span>
              <p style={{ fontWeight: item.weight }}>
                디자인 시스템 · Design system
              </p>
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
              제목은 Heading, 설명은 Body, 부가 정보는 Caption을 사용합니다.
            </p>
            <div className="site-type-example">
              <h4>프로젝트 설정</h4>
              <p>팀과 함께 작업할 프로젝트 정보를 관리합니다.</p>
              <p className="site-type-meta">마지막 수정 · 2026.11.02</p>
            </div>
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

export const usage = `import { TextField } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function TypographyExample() {
  return <>
    <h2 style={{ fontSize: 'var(--font-size-heading)',
                 lineHeight: 'var(--line-height-heading)',
                 fontWeight: 'var(--font-weight-semibold)' }}>프로젝트 설정</h2>
    <p style={{ fontSize: 'var(--font-size-body)',
                lineHeight: 'var(--line-height-body)' }}>팀과 함께 작업할 프로젝트 정보를 관리합니다.</p>
    <p style={{ fontSize: 'var(--font-size-caption)',
                lineHeight: 'var(--line-height-caption)',
                color: 'var(--text-secondary)' }}>마지막 수정 · 2026.11.02</p>
    <TextField label="프로젝트 이름"
               helperText="팀원이 알아보기 쉬운 이름을 입력해주세요." />
  </>;
}`;
