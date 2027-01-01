import { Grid, TextArea, TextField } from "@idenflu/idf-ui-react";
import { SearchIcon, UserIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const variants = [
  { variant: "default", title: "기본 · default", suffix: "기본" },
  { variant: "fill", title: "채움 · fill", suffix: "채움" },
] as const;

const code = `import { TextArea, TextField } from '@idenflu/idf-ui-react';
import { SearchIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

export function FillTextFieldsExample() {
  return <>
    <TextField label="키워드 · 채움" type="search" variant="fill" placeholder="컴포넌트 검색"
      prefix={<SearchIcon />} prefixDecorative />
    <TextField label="도메인 · 채움" variant="fill" suffix=".idenflu.app"
      defaultValue="Idenflu UI" error="공백 없이 입력해주세요." />
    <TextArea label="요청 사항 · 채움" variant="fill" rows={3} placeholder="요청 사항을 입력해주세요." />
  </>;
}`;

export function TextFieldVariantDemo() {
  return (
    <Section
      id="text-field-variant"
      title="기본과 채움 스타일"
      description={'기본 스타일은 테두리로 입력 영역을 구분합니다. 검색이나 필터처럼 경계를 덜 강조할 때는 variant="fill"을 사용하세요. 편집할 수 있는 채움형에는 얇은 하단선이 있습니다. 읽기 전용은 두 스타일 모두 같은 옅은 배경과 테두리로 표시합니다. 마우스를 올리면 편집할 수 있는 필드에 전체 테두리를, 포커스하면 포커스 링을 표시합니다.'}
    >
      <ExampleFrame language="tsx" label="채움 스타일 텍스트 필드 코드" code={code}>
        <Grid
          container
          columns={{ xs: 1, sm: 2 }}
          rowGap={24}
          columnGap={32}
          alignItems="start"
          className="site-field-grid"
        >
          {variants.map(({ variant, title, suffix }) => (
            <div key={variant} className="site-stack">
              <h3 className="site-example-title">{title}</h3>
              <TextField
                label={`키워드 · ${suffix}`}
                type="search"
                variant={variant}
                placeholder="컴포넌트 검색"
                prefix={<SearchIcon />}
                prefixDecorative
              />
              <TextField
                label={`문서 제목 · ${suffix}`}
                variant={variant}
                defaultValue="디자인 시스템 가이드"
              />
              <TextField
                label={`도메인 · ${suffix}`}
                variant={variant}
                suffix=".idenflu.app"
                defaultValue="Idenflu UI"
                error="공백 없이 입력해주세요."
              />
              <TextField
                label={`발급 번호 · ${suffix}`}
                variant={variant}
                readOnly
                defaultValue="IDN-1024"
              />
              <TextField
                label={`담당 부서 · ${suffix}`}
                variant={variant}
                disabled
                placeholder="지정할 수 없음"
                prefix={<UserIcon />}
                prefixDecorative
              />
              <TextArea
                label={`요청 사항 · ${suffix}`}
                variant={variant}
                rows={3}
                placeholder="요청 사항을 입력해주세요."
              />
            </div>
          ))}
        </Grid>
      </ExampleFrame>
    </Section>
  );
}
