import { ExampleSource } from "../../../components/ExampleSource";
import { Grid, Divider } from '@idenflu/idf-ui-react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { APIReference } from "./api-reference";

export function DividerDemos() {
  return <>
    <Section title="기본 구분선" description="관련된 내용을 그룹으로 묶고, 다른 그룹 사이에 가로 구분선을 넣습니다.">
      <ExampleSource id="doc-components-divider-section-5" code={usage}>
        <div className="site-example">
          <div><h3 className="site-example-title">프로젝트 정보</h3><p className="site-caption">프로젝트 이름과 설명을 관리합니다.</p></div>
          <Divider aria-label="프로젝트 정보와 공유 설정 구분" />
          <div><h3 className="site-example-title">공유 설정</h3><p className="site-caption">프로젝트에 접근할 수 있는 팀원을 관리합니다.</p></div>
        </div>
      </ExampleSource>
    </Section>
    <Section id="divider-usage" numbered={false} title="사용 기준" description="Divider는 관련 콘텐츠 그룹 사이의 경계를 표시합니다.">
      <ul className="site-stack">
        <li>구분에 의미가 있으면 label이나 aria-label로 구분하는 내용을 알립니다. 장식으로만 쓰면 decorative를 지정합니다.</li>
        <li>영역 사이의 간격만 필요하면 구분선 대신 Box나 Grid의 gap을 사용합니다.</li>
        <li>List와 Table은 항목마다 구분선을 표시하므로 항목 사이에 Divider를 추가하지 않습니다.</li>
      </ul>
    </Section>
    <Section title="텍스트 구분선" description="가운데 또는 시작·끝에 짧은 문구를 넣어 다음 영역의 의미를 설명합니다.">
      <ExampleFrame language="tsx" label="텍스트 구분선 코드" code={labelCode}>
        <div className="site-stack">
          <div className="site-example"><span className="site-caption">가운데 정렬</span><Divider label="또는" /></div>
          <div className="site-example"><span className="site-caption">시작 정렬</span><Divider align="start" label="기본 정보" /></div>
          <div className="site-example"><span className="site-caption">끝 정렬</span><Divider align="end" label="추가 설정" /></div>
        </div>
      </ExampleFrame>
    </Section>
    <Section title="세로 구분선" description="한 줄에 배치된 정보나 도구 그룹을 구분합니다. 구분선 높이는 부모 영역에 맞춰 늘어납니다.">
      <ExampleFrame language="tsx" label="세로 구분선 코드" code={verticalCode}>
        <div className="site-stack">
          <div className="site-example"><div className="site-divider-inline"><span>디자인 팀</span><Divider orientation="vertical" aria-label="담당 팀과 문서 수 구분" /><span>문서 3개</span></div></div>
          <div className="site-example">
            <div className="site-divider-inline" style={{ minHeight: 'var(--ids-space-20)' }}>
              <span>파일 업로드</span>
              <Divider orientation="vertical" label="또는" />
              <span>링크로 가져오기</span>
            </div>
          </div>
        </div>
      </ExampleFrame>
    </Section>
    <Section title="선 스타일" description="기본 실선과 점선을 비교합니다. 장식만 필요한 경우 decorative로 구분선의 의미를 숨깁니다.">
      <ExampleFrame language="tsx" label="구분선 스타일 코드" code={lineCode}>
        <Grid container columns={{xs:1,sm:2}} rowGap={24} columnGap={32} alignItems="start" className="site-field-grid">
          <div className="site-example"><h3 className="site-example-title">실선</h3><Divider decorative /><p className="site-caption">관련 영역 사이의 기본 경계</p></div>
          <div className="site-example"><h3 className="site-example-title">점선</h3><Divider variant="dashed" decorative /><p className="site-caption">보조 영역 사이의 가벼운 경계</p></div>
        </Grid>
      </ExampleFrame>
    </Section>
    <APIReference />
  </>;
}

export const usage = `import { Box, Divider } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function DividerExample() {
  return <Box display="grid" gap="var(--ids-space-04)">
    <div>
      <h3>프로젝트 정보</h3>
      <p>프로젝트 이름과 설명을 관리합니다.</p>
    </div>
    <Divider aria-label="프로젝트 정보와 공유 설정 구분" />
    <div>
      <h3>공유 설정</h3>
      <p>프로젝트에 접근할 수 있는 팀원을 관리합니다.</p>
    </div>
  </Box>;
}`;

const labelCode = `import { Divider } from "@idenflu/idf-ui-react";

<Divider label="또는" />
<Divider align="start" label="기본 정보" />
<Divider align="end" label="추가 설정" />`;

const verticalCode = `import { Box, Divider } from "@idenflu/idf-ui-react";

<Box display="flex" alignItems="center" gap="var(--ids-space-04)">
  <span>디자인 팀</span>
  <Divider orientation="vertical" aria-label="담당 팀과 문서 수 구분" />
  <span>문서 3개</span>
</Box>

<Box display="flex" alignItems="center" gap="var(--ids-space-04)" minHeight="var(--ids-space-20)">
  <span>파일 업로드</span>
  <Divider orientation="vertical" label="또는" />
  <span>링크로 가져오기</span>
</Box>`;

const lineCode = `import { Divider } from "@idenflu/idf-ui-react";

<Divider decorative />
<Divider variant="dashed" decorative />`;
