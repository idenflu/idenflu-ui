import { ExampleSource } from "../../../components/ExampleSource";
import * as React from 'react';
import { Alert, Badge, Button, Card, CardTitle, CardDescription, CodeBlock, Grid, GridItem, Icon, Progress, Select, TextArea, TextField } from '@idenflu/idf-ui-react';
import { Section } from '../../../components/Section';
import { APIReference } from './api-reference';

const projects = [
  {name:'디자인 시스템', team:'프로덕트 디자인', progress:72, status:'진행 중'},
  {name:'브랜드 가이드', team:'브랜드 디자인', progress:45, status:'검토 중'},
  {name:'서비스 운영', team:'서비스 기획', progress:100, status:'완료'},
] as const;

function ResponsiveCards() {
  return <Section id="grid-responsive" title="반응형 카드 배치" description="기본 1열에서 600px 이상 2열, 1200px 이상 3열로 바뀝니다. 각 항목의 순서는 화면 크기와 관계없이 유지됩니다.">
    <Grid id="grid-responsive-cards" columns={{base:1, sm:2, lg:3}} gap={16}>
      {projects.map(project => <Card key={project.name} className="site-stack">
        <div className="site-row"><Icon name="folder" /><Badge color={project.progress === 100 ? 'success' : 'primary'}>{project.status}</Badge></div>
        <div><CardTitle style={{margin:0}}>{project.name}</CardTitle><CardDescription className="site-caption">{project.team}</CardDescription></div>
        <div className="site-stack"><Progress value={project.progress} max={100} aria-label={`${project.name} 진행률`} /><span className="site-caption">진행률 {project.progress}%</span></div>
      </Card>)}
    </Grid>
    <p className="site-caption"><code>{'columns={{ base:1, sm:2, lg:3 }}'}</code> · <code>{'gap={16}'}</code>: 16px 간격</p>
    <CodeBlock code={responsiveCode} language="tsx" copy aria-label="반응형 카드 배치 코드" />
  </Section>;
}

function FormGrid() {
  const [result, setResult] = React.useState('');
  const [error, setError] = React.useState('');
  const nameRef = React.useRef<HTMLInputElement>(null);
  return <Section id="grid-spans" title="폼과 열 병합" description="설명은 넓은 화면에서 두 열을 사용하고, 안내와 동작 영역은 항상 전체 너비를 사용합니다. 작은 화면에서는 모든 항목이 한 열로 이어집니다.">
    <form onReset={() => {setResult(''); setError('');}} onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget), name = String(data.get('name') || '').trim();
      if (!name) {setError('프로젝트 이름을 입력해주세요.'); nameRef.current?.focus(); return;}
      setError(''); setResult(`프로젝트를 만들었습니다: ${name}`);
    }} noValidate>
      <Grid id="grid-form-layout" columns={{base:1, sm:2, lg:3}} gap={24} alignItems="start">
        <TextField ref={nameRef} label="프로젝트 이름" name="name" required defaultValue="디자인 시스템 개선" error={error || undefined} onChange={() => {setError('');setResult('');}} />
        <Select label="담당 팀" name="team" defaultValue="design" onValueChange={() => setResult('')} options={[{value:'design',label:'프로덕트 디자인'},{value:'engineering',label:'플랫폼 개발'},{value:'planning',label:'서비스 기획'}]} />
        <Select label="공유 범위" name="visibility" defaultValue="team" onValueChange={() => setResult('')} options={[{value:'team',label:'팀원에게 공개'},{value:'workspace',label:'워크스페이스에 공개'}]} />
        <GridItem id="grid-form-description" colSpan={{base:1, sm:2, lg:2}}><TextArea label="프로젝트 설명" name="description" rows={3} defaultValue="제품 전반에서 일관된 경험을 제공하기 위한 프로젝트입니다." onChange={() => setResult('')} /></GridItem>
        <TextField label="담당자" name="owner" defaultValue="김민수" onChange={() => setResult('')} />
        <GridItem id="grid-form-notice" colSpan="full"><Alert>전체 너비 항목은 <code>colSpan="full"</code>을 사용합니다. 열 수가 바뀌어도 가로 넘침이 생기지 않습니다.</Alert></GridItem>
        <GridItem colSpan="full"><div className="site-row"><Button type="submit">프로젝트 만들기</Button><Button type="reset" variant="outline">입력 초기화</Button></div></GridItem>
      </Grid>
    </form>
    <p role="status" className="component-helper">{result || '폼을 제출하면 입력한 프로젝트 이름을 확인할 수 있습니다.'}</p>
    <ExampleSource id="doc-components-grid-section-6" code={gridUsage} />
  </Section>;
}

function SpacingGrid() {
  const [gap, setGap] = React.useState<number | string>(16);
  const [alignment, setAlignment] = React.useState<'start' | 'center' | 'end' | 'stretch'>('stretch');
  return <Section id="grid-spacing" title="간격과 정렬" description="간격은 Box와 같이 숫자(px)나 CSS 길이 문자열로 지정합니다. 서로 다른 높이의 항목을 시작·가운데·끝에 맞추거나 같은 높이로 늘릴 수 있습니다.">
    <Grid columns={{base:1, sm:2}} gap={16} alignItems="end" style={{maxWidth:520}}>
      <Select label="Grid 간격" value={String(gap)} onValueChange={value => setGap(/^\d+$/.test(value) ? Number(value) : value)} options={[...[8,16,24,32].map(value => ({value:String(value),label:`${value}px`})), {value:'var(--space-06)',label:'var(--space-06) · 여백 배율 반영'}]} />
      <Select label="Grid 세로 정렬" value={alignment} onValueChange={value => setAlignment(value as typeof alignment)} options={[{value:'stretch',label:'늘이기 · stretch'},{value:'start',label:'시작 · start'},{value:'center',label:'가운데 · center'},{value:'end',label:'끝 · end'}]} />
    </Grid>
    <Grid id="grid-spacing-preview" columns={{base:1, sm:3}} gap={gap} alignItems={alignment} style={{minHeight:240, padding:'var(--space-04)', background:'var(--surface)', border:'1px solid var(--border-subtle)'}}>
      <div className="site-example" style={{background:'var(--field-background)'}}><h3 className="site-example-title">간단한 정보</h3><p>프로젝트 12개</p></div>
      <div className="site-example" style={{background:'var(--field-background)'}}><h3 className="site-example-title">요약과 상태</h3><p>이번 주에 4개 프로젝트를 진행하고 있습니다.</p><div><Badge color="primary">진행 중</Badge></div></div>
      <div className="site-example" style={{background:'var(--field-background)'}}><h3 className="site-example-title">다음 일정</h3><p>팀 리뷰</p><p className="site-caption">목요일 오후 2시<br />완료한 작업과 다음 계획을 공유합니다.</p><div><Badge color="warning">검토 필요</Badge></div></div>
    </Grid>
    <p className="site-caption"><code>gap</code>은 두 축에 적용합니다. <code>rowGap</code>·<code>columnGap</code>으로 각 축의 간격을 따로 지정할 수 있습니다. 숫자 간격은 고정 픽셀이고, <code>{'gap="var(--space-06)"'}</code>처럼 여백 토큰을 문자열로 지정하면 화면 조정의 여백 배율도 따릅니다.</p>
    <CodeBlock code={spacingCode} language="tsx" copy aria-label="Grid 간격과 정렬 코드" />
  </Section>;
}

function DashboardGrid() {
  return <Section id="grid-dashboard" title="중첩 그리드와 행 병합" description="프로젝트 영역은 넓은 화면에서 두 열과 두 행을 사용합니다. 영역 내부에는 별도의 Grid를 배치하고, 모바일에서는 문서 순서대로 한 열에 표시합니다.">
    <Grid id="grid-dashboard-layout" columns={{base:1, sm:2, lg:3}} gap={16}>
      <GridItem colSpan={{base:1, sm:2}} rowSpan={{base:1, lg:2}}><Card className="site-stack" style={{height:'100%'}}>
        <div><CardTitle style={{margin:0}}>프로젝트 현황</CardTitle><CardDescription className="site-caption">이번 주 작업 진행 상황</CardDescription></div>
        <Grid columns={{base:1, sm:2}} gap={16}>
          <div className="site-example"><span className="site-caption">전체 작업</span><strong style={{fontSize:'var(--font-size-heading)'}}>48</strong></div>
          <div className="site-example"><span className="site-caption">완료한 작업</span><strong style={{fontSize:'var(--font-size-heading)'}}>32</strong></div>
        </Grid>
        {projects.map(project => <div key={project.name} className="site-stack"><div className="site-row" style={{justifyContent:'space-between'}}><span>{project.name}</span><span className="site-caption">{project.progress}%</span></div><Progress value={project.progress} max={100} aria-label={`대시보드 ${project.name} 진행률`} /></div>)}
      </Card></GridItem>
      <Card className="site-stack"><CardTitle style={{margin:0}}>팀원</CardTitle><strong style={{fontSize:'var(--font-size-heading)'}}>8명</strong><CardDescription className="site-caption">디자인·개발·기획이 함께 참여합니다.</CardDescription></Card>
      <Card className="site-stack"><CardTitle style={{margin:0}}>다음 리뷰</CardTitle><CardDescription>11월 12일 · 오후 2시</CardDescription><div><Badge color="primary">예정됨</Badge></div></Card>
    </Grid>
    <CodeBlock code={dashboardCode} language="tsx" copy aria-label="중첩 그리드와 행 병합 코드" />
  </Section>;
}

export function GridDemos() {
  return <><ResponsiveCards /><FormGrid /><SpacingGrid /><DashboardGrid />
    <Section id="grid-reference" title="사용 기준" description="Grid는 콘텐츠 배치, GridItem은 개별 항목의 병합과 정렬을 담당합니다. div의 일반 HTML 속성·className·style·ref를 전달하며 별도 ARIA 역할을 부여하지 않습니다.">
      <p className="site-caption">문서 순서와 키보드 탐색 순서를 같은 흐름으로 유지하세요. 시각적 배치를 위해 항목의 순서를 바꾸지 않습니다. Grid는 role="grid"나 방향키 이동을 추가하지 않습니다. 내용이 길면 줄바꿈·말줄임 또는 해당 영역의 스크롤 정책을 함께 지정하세요. 검색·정렬·선택 등 표 기능이 필요한 경우 DataGrid를 사용합니다.</p>
    </Section>
    <APIReference />
  </>;
}

export const gridUsage = `import { useState } from 'react';
import { Alert, Button, Grid, GridItem, Select, TextArea, TextField } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ProjectGridExample() {
  const [result, setResult] = useState('');
  return <form onReset={() => setResult('')} onSubmit={event => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = String(values.get('name') || '').trim();
    setResult(name ? '프로젝트를 만들었습니다: ' + name : '이름을 입력해주세요.');
  }}>
    <Grid columns={{ base:1, sm:2, lg:3 }} gap={24} alignItems="start">
      <TextField label="프로젝트 이름" name="name" required />
      <Select label="담당 팀" name="team" defaultValue="design"
              options={[{ value:'design', label:'프로덕트 디자인' },
                        { value:'engineering', label:'플랫폼 개발' }]} />
      <Select label="공유 범위" name="visibility" defaultValue="team"
              options={[{ value:'team', label:'팀원에게 공개' },
                        { value:'workspace', label:'워크스페이스에 공개' }]} />
      <GridItem colSpan={{ base:1, sm:2, lg:2 }}>
        <TextArea label="프로젝트 설명" name="description" rows={3} />
      </GridItem>
      <TextField label="담당자" name="owner" />
      <GridItem colSpan="full">
        <Alert>전체 너비 항목은 colSpan="full"을 사용합니다.</Alert>
      </GridItem>
      <GridItem colSpan="full">
        <div style={{ display:'flex', flexWrap:'wrap', gap:'var(--space-02)' }}>
          <Button type="submit">프로젝트 만들기</Button>
          <Button type="reset" variant="outline">입력 초기화</Button>
        </div>
      </GridItem>
      <GridItem colSpan="full"><p role="status">{result}</p></GridItem>
    </Grid>
  </form>;
}`;

const responsiveCode = `import { Badge, Card, CardDescription, CardTitle, Grid, Progress } from "@idenflu/idf-ui-react";

<Grid columns={{ base: 1, sm: 2, lg: 3 }} gap={16}>
  <Card>
    <Badge color="primary">진행 중</Badge>
    <CardTitle>디자인 시스템</CardTitle>
    <CardDescription>프로덕트 디자인</CardDescription>
    <Progress value={72} max={100} aria-label="디자인 시스템 진행률" />
  </Card>
  <Card>
    <Badge color="primary">검토 중</Badge>
    <CardTitle>브랜드 가이드</CardTitle>
    <CardDescription>브랜드 디자인</CardDescription>
    <Progress value={45} max={100} aria-label="브랜드 가이드 진행률" />
  </Card>
  <Card>
    <Badge color="success">완료</Badge>
    <CardTitle>서비스 운영</CardTitle>
    <CardDescription>서비스 기획</CardDescription>
    <Progress value={100} max={100} aria-label="서비스 운영 진행률" />
  </Card>
</Grid>`;

const spacingCode = `import { Grid } from "@idenflu/idf-ui-react";

<Grid columns={{ base: 1, sm: 3 }} gap={16} alignItems="stretch">
  <div>간단한 정보</div>
  <div>요약과 상태</div>
  <div>다음 일정</div>
</Grid>

<Grid columns={{ base: 1, sm: 3 }} gap="var(--space-06)" alignItems="center">
  <div>간단한 정보</div>
  <div>요약과 상태</div>
  <div>다음 일정</div>
</Grid>

<Grid columns={{ base: 1, sm: 3 }} rowGap={16} columnGap={32} alignItems="start">
  <div>간단한 정보</div>
  <div>요약과 상태</div>
  <div>다음 일정</div>
</Grid>`;

const dashboardCode = `import { Card, CardDescription, CardTitle, Grid, GridItem } from "@idenflu/idf-ui-react";

<Grid columns={{ base: 1, sm: 2, lg: 3 }} gap={16}>
  <GridItem colSpan={{ base: 1, sm: 2 }} rowSpan={{ base: 1, lg: 2 }}>
    <Card style={{ height: "100%" }}>
      <CardTitle>프로젝트 현황</CardTitle>
      <CardDescription>이번 주 작업 진행 상황</CardDescription>
      <Grid columns={{ base: 1, sm: 2 }} gap={16}>
        <div>전체 작업 48</div>
        <div>완료한 작업 32</div>
      </Grid>
    </Card>
  </GridItem>
  <Card>
    <CardTitle>팀원</CardTitle>
    <strong>8명</strong>
  </Card>
  <Card>
    <CardTitle>다음 리뷰</CardTitle>
    <CardDescription>11월 12일 · 오후 2시</CardDescription>
  </Card>
</Grid>`;
