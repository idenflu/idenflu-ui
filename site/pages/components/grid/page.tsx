import { ExampleSource } from "../../../components/ExampleSource";
import * as React from 'react';
import { Alert, Box, Chip, Button, Card, CardTitle, CardDescription, Grid, Progress, Select, TextArea, TextField } from '@idenflu/idf-ui-react';
import { FolderIcon } from '@idenflu/idf-ui-react/icons';
import { PreviewWidth } from '../../../components/PreviewWidth';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { APIReference } from './api-reference';

const projects = [
  {name:'디자인 시스템', team:'프로덕트 디자인', progress:72, status:'진행 중'},
  {name:'브랜드 가이드', team:'브랜드 디자인', progress:45, status:'검토 중'},
  {name:'서비스 운영', team:'서비스 기획', progress:100, status:'완료'},
] as const;

function ResponsiveCards() {
  return <Section id="grid-responsive" title="반응형 카드 배치" description="Grid의 콘텐츠 너비가 26rem 이상이면 2열, 60rem 이상이면 3열이 됩니다. 좁아지면 카드가 문서 순서대로 한 열에 놓입니다.">
    <ExampleFrame language="tsx" label="반응형 카드 배치 코드" code={responsiveCode}>
      <Grid container id="grid-responsive-cards" columns={{xs:1, sm:2, lg:3}} gap={16}>
        {projects.map(project => <Card key={project.name} className="site-stack">
          <div className="site-row"><FolderIcon /><Chip color={project.progress === 100 ? 'success' : 'info'}>{project.status}</Chip></div>
          <div><CardTitle style={{margin:0}}>{project.name}</CardTitle><CardDescription className="site-caption">{project.team}</CardDescription></div>
          <div className="site-stack"><Progress value={project.progress} max={100} aria-label={`${project.name} 진행률`} /><span className="site-caption">진행률 {project.progress}%</span></div>
        </Card>)}
      </Grid>
    </ExampleFrame>
    <p className="site-caption"><code>{'columns={{ xs:1, sm:2, lg:3 }}'}</code> · <code>{'gap={16}'}</code>: 16px 간격</p>
  </Section>;
}

// Each option only caps the Grid's width; the columns shown still follow its measured width.
const containerWidths = [
  {value:'320px', label:'최대 320px'},
  {value:'416px', label:'최대 416px'},
  {value:'640px', label:'최대 640px'},
  {value:'100%', label:'제한 없음'},
];
const containerCells = ['프로젝트명', '담당 팀', '상태', '담당자'];

function ContainerCell({children}: {children: React.ReactNode}) {
  return <Box padding="var(--ids-space-03)" border="1px solid var(--ids-border-subtle)" borderRadius="var(--ids-control-radius)" backgroundColor="var(--ids-surface)">{children}</Box>;
}

function ContainerColumnsGrid() {
  const [width, setWidth] = React.useState('100%');
  return <Section id="grid-container-columns" title="Grid 너비에 따른 열 수" description="최대 너비를 바꿔 균등 배치와 비율 배치를 비교하세요. 두 예제 모두 테두리와 안쪽 여백을 뺀 Grid의 콘텐츠 너비를 사용합니다. 루트 글꼴이 16px일 때 26rem은 416px, 40rem은 640px입니다. 예제 오른쪽의 조절 막대를 끌거나 방향키로 영역 너비를 바꾸면 실제 콘텐츠 너비와 적용 구간이 표시됩니다.">
    <ExampleFrame language="tsx" label="Grid 너비에 따른 열 수 코드" code={containerCode}>
      <Box maxWidth={280}><Select label="Grid 최대 너비" value={width} onValueChange={setWidth} options={containerWidths} /></Box>
      {/* Documentation-only: the frame and its readout are not part of the copied code. */}
      <PreviewWidth label="Grid 예제 너비" limit={width}>
        <h3 className="site-example-title">균등 배치 · 1열, 2열, 3열</h3>
        <Grid container id="grid-container-own" columns={{xs:1, sm:2, md:3}} gap="space-03" maxWidth={width}>
          {containerCells.map(label => <ContainerCell key={label}>{label}</ContainerCell>)}
          <Grid size={2}><ContainerCell>기간</ContainerCell></Grid>
        </Grid>
        <p className="site-caption">일반 자식은 한 칸씩 채웁니다. 기간은 <code>{'size={2}'}</code>로 두 칸을 차지하고 1열에서는 한 칸으로 줄어듭니다.</p>
        <h3 className="site-example-title">기본 12열 · 6칸, 3칸, 3칸</h3>
        <Grid container id="grid-ratio" gap="space-03" maxWidth={width}>
          <Grid size={{xs:12, md:6}}><ContainerCell>프로젝트명</ContainerCell></Grid>
          <Grid size={{xs:12, md:3}}><ContainerCell>담당 팀</ContainerCell></Grid>
          <Grid size={{xs:12, md:3}}><ContainerCell>상태</ContainerCell></Grid>
        </Grid>
        <p className="site-caption">기본 12열에서는 40rem부터 세 항목이 한 줄에 놓입니다. 그보다 좁으면 각 항목이 한 줄씩 차지합니다. 문서 영역이 최대 너비보다 좁으면 실제 영역의 너비를 따릅니다.</p>
      </PreviewWidth>
    </ExampleFrame>
  </Section>;
}

function FormGrid() {
  const [result, setResult] = React.useState('');
  const [error, setError] = React.useState('');
  const nameRef = React.useRef<HTMLInputElement>(null);
  return <Section id="grid-spans" title="폼과 열 병합" description="설명은 넓은 화면에서 두 열을 사용하고, 안내와 동작 영역은 항상 전체 너비를 사용합니다. 작은 화면에서는 모든 항목이 한 열로 이어집니다.">
    <ExampleSource id="doc-components-grid-section-6" code={gridUsage}>
      <form onReset={() => {setResult(''); setError('');}} onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget), name = String(data.get('name') || '').trim();
        if (!name) {setError('프로젝트 이름을 입력해주세요.'); nameRef.current?.focus(); return;}
        setError(''); setResult(`프로젝트를 만들었습니다: ${name}`);
      }} noValidate>
        <Grid container id="grid-form-layout" columns={{xs:1, sm:2, lg:3}} gap={24} alignItems="start">
          <TextField ref={nameRef} label="프로젝트 이름" name="name" required defaultValue="디자인 시스템 개선" error={error || undefined} onChange={() => {setError('');setResult('');}} />
          <Select label="담당 팀" name="team" defaultValue="design" onValueChange={() => setResult('')} options={[{value:'design',label:'프로덕트 디자인'},{value:'engineering',label:'플랫폼 개발'},{value:'planning',label:'서비스 기획'}]} />
          <Select label="공유 범위" name="visibility" defaultValue="team" onValueChange={() => setResult('')} options={[{value:'team',label:'팀원에게 공개'},{value:'workspace',label:'워크스페이스에 공개'}]} />
          <Grid id="grid-form-description" size={{xs:1, sm:2, lg:2}}><TextArea label="프로젝트 설명" name="description" rows={3} defaultValue="제품 전반에서 일관된 경험을 제공하기 위한 프로젝트입니다." onChange={() => setResult('')} /></Grid>
          <TextField label="담당자" name="owner" defaultValue="김민수" onChange={() => setResult('')} />
          <Grid id="grid-form-notice" size="full"><Alert>전체 너비 항목은 <code>size="full"</code>을 사용합니다. 열 수가 바뀌어도 가로 넘침이 생기지 않습니다.</Alert></Grid>
          <Grid size="full"><div className="site-row"><Button type="submit">프로젝트 만들기</Button><Button type="reset" variant="outline">입력 초기화</Button></div></Grid>
        </Grid>
      </form>
      <p role="status" className="component-helper">{result || '폼을 제출하면 입력한 프로젝트 이름을 확인할 수 있습니다.'}</p>
    </ExampleSource>
  </Section>;
}

function SpacingGrid() {
  const [gap, setGap] = React.useState<number | string>(16);
  const [alignment, setAlignment] = React.useState<'start' | 'center' | 'end' | 'stretch'>('stretch');
  return <Section id="grid-spacing" title="간격과 정렬" description="간격은 숫자(px), CSS 길이 또는 space-01부터 space-20까지의 토큰 이름으로 지정합니다. 서로 다른 높이의 항목을 시작·가운데·끝에 맞추거나 같은 높이로 늘릴 수 있습니다.">
    <ExampleFrame language="tsx" label="Grid 간격과 정렬 코드" code={spacingCode}>
      <Grid container columns={{xs:1, sm:2}} gap={16} alignItems="end" style={{maxWidth:520}}>
        <Select label="Grid 간격" value={String(gap)} onValueChange={value => setGap(/^\d+$/.test(value) ? Number(value) : value)} options={[...[8,16,24,32].map(value => ({value:String(value),label:`${value}px`})), {value:'space-03',label:'space-03 · 여백 배율 반영'}, {value:'var(--ids-space-06)',label:'var(--ids-space-06) · 여백 배율 반영'}]} />
        <Select label="Grid 세로 정렬" value={alignment} onValueChange={value => setAlignment(value as typeof alignment)} options={[{value:'stretch',label:'늘이기 · stretch'},{value:'start',label:'시작 · start'},{value:'center',label:'가운데 · center'},{value:'end',label:'끝 · end'}]} />
      </Grid>
      <Grid container id="grid-spacing-preview" columns={{xs:1, md:3}} gap={gap} alignItems={alignment} style={{minHeight:240, padding:'var(--ids-space-04)', background:'var(--ids-surface)', border:'1px solid var(--ids-border-subtle)', borderRadius:'var(--ids-control-radius)'}}>
        <div className="site-example" style={{background:'var(--ids-canvas)'}}><h3 className="site-example-title">간단한 정보</h3><p>프로젝트 12개</p></div>
        <div className="site-example" style={{background:'var(--ids-canvas)'}}><h3 className="site-example-title">요약과 상태</h3><p>이번 주에 4개 프로젝트를 진행하고 있습니다.</p><div><Chip color="info">진행 중</Chip></div></div>
        <div className="site-example" style={{background:'var(--ids-canvas)'}}><h3 className="site-example-title">다음 일정</h3><p>팀 리뷰</p><p className="site-caption">목요일 오후 2시<br />완료한 작업과 다음 계획을 공유합니다.</p><div><Chip color="warning">검토 필요</Chip></div></div>
      </Grid>
    </ExampleFrame>
    <p className="site-caption"><code>gap</code>은 두 축에 적용합니다. <code>rowGap</code>·<code>columnGap</code>으로 각 축의 간격을 따로 지정할 수 있습니다. 숫자 간격은 고정 픽셀이고, <code>{'gap="var(--ids-space-06)"'}</code>이나 <code>{'gap="space-06"'}</code>처럼 토큰을 지정하면 화면 조정의 여백 배율도 따릅니다.</p>
  </Section>;
}

function DashboardGrid() {
  return <Section id="grid-dashboard" title="중첩 그리드와 행 병합" description="프로젝트 영역은 Grid의 너비가 60rem 이상이면 두 열과 두 행을 사용합니다. 영역 내부에는 별도의 Grid를 배치하고, 내부 Grid가 26rem보다 좁으면 한 열에 표시합니다.">
    <ExampleFrame language="tsx" label="중첩 그리드와 행 병합 코드" code={dashboardCode}>
      <Grid container id="grid-dashboard-layout" columns={{xs:1, sm:2, lg:3}} gap={16}>
        <Grid size={{xs:1, sm:2}} rowSpan={{xs:1, lg:2}}><Card className="site-stack" style={{height:'100%'}}>
          <div><CardTitle style={{margin:0}}>프로젝트 현황</CardTitle><CardDescription className="site-caption">이번 주 작업 진행 상황</CardDescription></div>
          <Grid container columns={{xs:1, sm:2}} gap={16}>
            <div className="site-example"><span className="site-caption">전체 작업</span><strong style={{fontSize:'var(--ids-font-size-heading)'}}>48</strong></div>
            <div className="site-example"><span className="site-caption">완료한 작업</span><strong style={{fontSize:'var(--ids-font-size-heading)'}}>32</strong></div>
          </Grid>
          {projects.map(project => <div key={project.name} className="site-stack"><div className="site-row" style={{justifyContent:'space-between'}}><span>{project.name}</span><span className="site-caption">{project.progress}%</span></div><Progress value={project.progress} max={100} aria-label={`대시보드 ${project.name} 진행률`} /></div>)}
        </Card></Grid>
        <Card className="site-stack"><CardTitle style={{margin:0}}>팀원</CardTitle><strong style={{fontSize:'var(--ids-font-size-heading)'}}>8명</strong><CardDescription className="site-caption">디자인·개발·기획이 함께 참여합니다.</CardDescription></Card>
        <Card className="site-stack"><CardTitle style={{margin:0}}>다음 리뷰</CardTitle><CardDescription>11월 12일 · 오후 2시</CardDescription><div><Chip color="info">예정됨</Chip></div></Card>
      </Grid>
    </ExampleFrame>
  </Section>;
}

export function GridDemos() {
  return <><ResponsiveCards />
    <Section id="grid-reference" numbered={false} title="사용 기준" description="Grid에 container를 지정하면 기본 12열의 영역이 됩니다. 한 열만 쓰려면 columns에 1을 지정합니다. container를 생략하면 한 항목이 됩니다. div의 일반 HTML 속성·className·style·ref를 전달하며 별도 ARIA 역할을 부여하지 않습니다.">
      <p className="site-caption">문서 순서와 키보드 탐색 순서를 같은 흐름으로 유지하세요. 시각적 배치를 위해 항목의 순서를 바꾸지 않습니다. Grid는 role="grid"나 방향키 이동을 추가하지 않습니다. 내용이 길면 줄바꿈·말줄임 또는 해당 영역의 스크롤 정책을 함께 지정하세요. 검색·정렬·선택 등 표 기능이 필요한 경우 DataGrid를 사용합니다.</p>
    </Section><ContainerColumnsGrid /><FormGrid /><SpacingGrid /><DashboardGrid />
    <APIReference />
  </>;
}

export const gridUsage = `import { useState } from 'react';
import { Alert, Button, Grid, Select, TextArea, TextField } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function ProjectGridExample() {
  const [result, setResult] = useState('');
  return <form onReset={() => setResult('')} onSubmit={event => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = String(values.get('name') || '').trim();
    setResult(name ? '프로젝트를 만들었습니다: ' + name : '이름을 입력해주세요.');
  }}>
    <Grid container columns={{ xs:1, sm:2, lg:3 }} gap={24} alignItems="start">
      <TextField label="프로젝트 이름" name="name" required />
      <Select label="담당 팀" name="team" defaultValue="design"
              options={[{ value:'design', label:'프로덕트 디자인' },
                        { value:'engineering', label:'플랫폼 개발' }]} />
      <Select label="공유 범위" name="visibility" defaultValue="team"
              options={[{ value:'team', label:'팀원에게 공개' },
                        { value:'workspace', label:'워크스페이스에 공개' }]} />
      <Grid size={{ xs:1, sm:2, lg:2 }}>
        <TextArea label="프로젝트 설명" name="description" rows={3} />
      </Grid>
      <TextField label="담당자" name="owner" />
      <Grid size="full">
        <Alert>전체 너비 항목은 size="full"을 사용합니다.</Alert>
      </Grid>
      <Grid size="full">
        <div style={{ display:'flex', flexWrap:'wrap', gap:'var(--ids-space-02)' }}>
          <Button type="submit">프로젝트 만들기</Button>
          <Button type="reset" variant="outline">입력 초기화</Button>
        </div>
      </Grid>
      <Grid size="full"><p role="status">{result}</p></Grid>
    </Grid>
  </form>;
}`;

const responsiveCode = `import { Chip, Card, CardDescription, CardTitle, Grid, Progress } from "@idenflu/idf-ui-react";

<Grid container columns={{ xs: 1, sm: 2, lg: 3 }} gap={16}>
  <Card>
    <Chip color="info">진행 중</Chip>
    <CardTitle>디자인 시스템</CardTitle>
    <CardDescription>프로덕트 디자인</CardDescription>
    <Progress value={72} max={100} aria-label="디자인 시스템 진행률" />
  </Card>
  <Card>
    <Chip color="info">검토 중</Chip>
    <CardTitle>브랜드 가이드</CardTitle>
    <CardDescription>브랜드 디자인</CardDescription>
    <Progress value={45} max={100} aria-label="브랜드 가이드 진행률" />
  </Card>
  <Card>
    <Chip color="success">완료</Chip>
    <CardTitle>서비스 운영</CardTitle>
    <CardDescription>서비스 기획</CardDescription>
    <Progress value={100} max={100} aria-label="서비스 운영 진행률" />
  </Card>
</Grid>`;

const containerCode = `import { Grid } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

export function GridWidthExample() {
  return <>
    <h3>균등 배치</h3>
    <Grid container columns={{ xs: 1, sm: 2, md: 3 }} gap="space-03">
      <div>프로젝트명</div>
      <div>담당 팀</div>
      <div>상태</div>
      <div>담당자</div>
      <Grid size={2}>기간</Grid>
    </Grid>
    <h3>기본 12열의 비율 배치</h3>
    <Grid container gap="space-03">
      <Grid size={{ xs: 12, md: 6 }}>프로젝트명</Grid>
      <Grid size={{ xs: 12, md: 3 }}>담당 팀</Grid>
      <Grid size={{ xs: 12, md: 3 }}>상태</Grid>
    </Grid>
  </>;
}`;

const spacingCode = `import { Grid } from "@idenflu/idf-ui-react";
import '@idenflu/idf-ui-react/styles.css';

export function SpacingExample() {
  return (
    <Grid container columns={{ xs: 1, md: 3 }} alignItems="start"
      gap={{ xs: "space-03", md: "space-06" }} columnGap={32}>
      <div>간단한 정보</div>
      <div>요약과 상태</div>
      <div>다음 일정</div>
    </Grid>
  );
}`;

const dashboardCode = `import { Card, CardDescription, CardTitle, Grid } from "@idenflu/idf-ui-react";

<Grid container columns={{ xs: 1, sm: 2, lg: 3 }} gap={16}>
  <Grid size={{ xs: 1, sm: 2 }} rowSpan={{ xs: 1, lg: 2 }}>
    <Card style={{ height: "100%" }}>
      <CardTitle>프로젝트 현황</CardTitle>
      <CardDescription>이번 주 작업 진행 상황</CardDescription>
      <Grid container columns={{ xs: 1, sm: 2 }} gap={16}>
        <div>전체 작업 48</div>
        <div>완료한 작업 32</div>
      </Grid>
    </Card>
  </Grid>
  <Card>
    <CardTitle>팀원</CardTitle>
    <strong>8명</strong>
  </Card>
  <Card>
    <CardTitle>다음 리뷰</CardTitle>
    <CardDescription>11월 12일 · 오후 2시</CardDescription>
  </Card>
</Grid>`;
