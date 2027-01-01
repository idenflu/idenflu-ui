import * as React from 'react';
import { Button, DataGrid, Grid, Segmented, TextField } from '@idenflu/idf-ui-react';
import { createThemeCss } from '@idenflu/idf-ui-react/theme';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import brands from './brands.json';

const css = brands.map(brand => createThemeCss(brand).css).join('\n');
const options = brands.map(({name}) => ({value:name, label:name}));

function BrandApp({title}: {title:string}) {
  const [brand, setBrand] = React.useState(brands[0].name);
  const [project, setProject] = React.useState('봄 기획전');
  const [draft, setDraft] = React.useState(project);
  return <div style={{minWidth:0}}>
    <h3 className="site-example-title">{title}</h3>
    <Segmented label={title + ' 브랜드'} options={options} value={brand} onValueChange={setBrand} />
    <div data-brand={brand} style={{background:'var(--ids-canvas)', color:'var(--ids-text)', padding:'var(--ids-space-04)', display:'grid', gap:'var(--ids-space-03)', gridTemplateColumns:'minmax(0, 1fr)'}}>
      <TextField label="프로젝트 이름" value={draft} onChange={event => setDraft(event.target.value)} />
      <Button onClick={() => setProject(draft.trim())} disabled={!draft.trim()}>이름 저장</Button>
      <DataGrid label={title + ' 프로젝트'} rows={[{id:'spring', name:project}]}
        columns={[{id:'name', header:'프로젝트', accessor:row => row.name}]} getRowId={row => row.id}
        selectable defaultSelectedRowIds={['spring']} pagination={false} />
    </div>
  </div>;
}

const example = `import { createThemeCss } from '@idenflu/idf-ui-react/theme';

const brands = ${JSON.stringify(brands, null, 2)};

export const css = brands.map(brand => createThemeCss(brand).css).join('\\n');`;

export function BrandThemes() {
  return <Section title="여러 앱에서 브랜드 공유하기"
    description="두 앱에서 같은 설정을 읽습니다. 한쪽만 forest로 바꾸고 화면 테마를 전환해 버튼, 입력창, 선택 행을 비교해 보세요.">
    <ExampleFrame language="ts" maxHeight={320} label="브랜드별 CSS 만들기" code={example}>
      <style>{css}</style>
      <Grid container columns={{xs:1,md:2}} rowGap={24} columnGap={24} alignItems="start">
        <BrandApp title="영업 앱" />
        <BrandApp title="운영 앱" />
      </Grid>
    </ExampleFrame>
    <p className="site-caption">빌드에서 만든 CSS를 styles.css 뒤에 불러오고 각 앱이나 영역에 <code>data-brand="ocean"</code> 또는 <code>data-brand="forest"</code>를 지정합니다. 두 모드에 쓸 크기는 common에, 모드별 색은 light와 dark에 둡니다.</p>
  </Section>;
}
