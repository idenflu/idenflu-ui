import * as React from 'react';
import { Button, DataGrid, Grid, Segmented, Select, TextField } from '@idenflu/idf-ui-react';
import { createDensityCss, createThemeCss, type ScreenDensity } from '@idenflu/idf-ui-react/theme';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';

// A color-only brand. Heights and spacing stay with the screen density.
const plum = {
  name: 'plum',
  light: { '--ids-primary': '#6b2f8f' },
  dark: { '--ids-primary': '#d9b3f2' },
} as const;
const brand = createThemeCss(plum);
const css = brand.css + '\n' + createDensityCss();

const brandOptions = [{ value: 'default', label: '기본' }, { value: 'plum', label: '예시 브랜드' }];
const densityOptions: { value: ScreenDensity; label: string }[] = [
  { value: 'compact', label: '조밀' },
  { value: 'default', label: '기본' },
  { value: 'comfortable', label: '여유' },
];
const statusOptions = [{ value: 'active', label: '진행 중' }, { value: 'done', label: '완료' }];
const rows = [
  { id: 'spring', name: '봄 기획전 상세 페이지와 모바일 안내 화면을 함께 개편하는 프로젝트', owner: '김하늘' },
  { id: 'members', name: '멤버십 개편', owner: '이바다' },
];

function settingsCode(brandName: string, density: ScreenDensity) {
  const branded = brandName === plum.name;
  return `import '@idenflu/idf-ui-react/styles.css';
import { createDensityCss${branded ? ', createThemeCss' : ''} } from '@idenflu/idf-ui-react/theme';
${branded ? `
const brand = createThemeCss(${JSON.stringify(plum, null, 2)});
` : ''}
const css = ${branded ? "brand.css + '\\n' + " : ''}createDensityCss();

export function Area({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{css}</style>
      <section${branded ? ` data-brand="${plum.name}"` : ''} data-screen-density="${density}">{children}</section>
    </>
  );
}`;
}

function DensityPanel({ title, initialBrand, initialDensity }: { title: string; initialBrand: string; initialDensity: ScreenDensity }) {
  const [brandName, setBrandName] = React.useState(initialBrand);
  const [density, setDensity] = React.useState(initialDensity);
  const [name, setName] = React.useState('');
  const [saved, setSaved] = React.useState('');
  const [failed, setFailed] = React.useState(true);
  return (
    <section aria-label={title} data-density-panel className="site-stack" style={{ minWidth: 0 }}>
      <h3 className="site-example-title">{title}</h3>
      <ExampleFrame language="tsx" maxHeight={320} label={title + ' 설정 코드'} code={settingsCode(brandName, density)}>
        <Segmented label={title + ' 브랜드'} options={brandOptions} value={brandName} onValueChange={setBrandName} />
        <Segmented label={title + ' 밀도'} options={densityOptions} value={density} onValueChange={(value) => setDensity(value as ScreenDensity)} />
        <div
          data-density-area
          data-brand={brandName === 'default' ? undefined : brandName}
          data-screen-density={density}
          style={{ display: 'grid', gap: 'var(--ids-space-03)', gridTemplateColumns: 'minmax(0, 1fr)', padding: 'var(--ids-space-04)', background: 'var(--ids-canvas)', color: 'var(--ids-text)' }}
        >
          <form
            noValidate
            style={{ display: 'grid', gap: 'var(--ids-space-03)', gridTemplateColumns: 'minmax(0, 1fr)' }}
            onSubmit={(event) => {
              event.preventDefault();
              setFailed(!name.trim());
              setSaved(name.trim() ? `${name.trim()} 저장` : '');
            }}
          >
            <TextField
              label="외부 협력사와 함께 확인할 프로젝트 이름"
              value={name}
              onChange={(event) => setName(event.target.value)}
              error={failed && !name.trim() ? '프로젝트 이름을 입력해 주세요.' : undefined}
            />
            <Select label="진행 상태" options={statusOptions} defaultValue="active" />
            <Button type="submit">저장</Button>
            <p className="site-caption" role="status">{saved}</p>
          </form>
          <DataGrid
            label={title + ' 프로젝트'}
            rows={rows}
            columns={[
              { id: 'name', header: '프로젝트', accessor: (row) => row.name },
              { id: 'owner', header: '담당자', accessor: (row) => row.owner },
            ]}
            getRowId={(row) => row.id}
            selectable
            defaultSelectedRowIds={['spring']}
            pagination={false}
          />
        </div>
      </ExampleFrame>
    </section>
  );
}

export function DensityPresets() {
  return (
    <Section
      id="sizes-density"
      title="브랜드와 화면 밀도 조합"
      description="브랜드는 색과 상태 대비를, 밀도는 컨트롤 높이와 간격을 정합니다. 두 영역에서 따로 바꾸고 화면 테마를 전환해 입력, 버튼, 표와 선택 목록을 비교해 보세요."
    >
      <style>{css}</style>
      <Grid container columns={{ xs: 1, md: 2 }} rowGap={24} columnGap={24} alignItems="start">
        <DensityPanel title="첫 번째 영역" initialBrand="default" initialDensity="compact" />
        <DensityPanel title="두 번째 영역" initialBrand="plum" initialDensity="comfortable" />
      </Grid>
      <ul className="site-install-notes">
        <li>조밀은 높이 32px·간격 단위 3px, 기본은 36px·4px, 여유는 40px·5px입니다. 속성을 지정하지 않으면 지금 화면 그대로입니다.</li>
        <li><code>size</code>를 지정한 컨트롤은 밀도의 높이에서 sm은 4px 낮추고 lg는 4px 높입니다.</li>
        <li>DataGrid의 <code>density</code>는 표의 행 크기를 따로 정합니다. 화면 밀도는 바꾸지 않습니다. 머리글은 컨트롤 기준 높이보다 기본 12px, <code>density="compact"</code> 4px 높습니다.</li>
        <li>앱 클래스에 선언한 <code>--ids-control-base-height</code>와 <code>--ids-space-unit</code>은 밀도 CSS보다 뒤에 불러오면 우선합니다. 안쪽 영역의 <code>data-screen-density</code>는 바깥 영역보다 우선합니다.</li>
        <li>색 설정만 가진 브랜드를 사용하세요. 브랜드에 <code>--ids-control-base-height</code>가 있으면 같은 영역이나 안쪽 테마 영역에서 그 높이가 남을 수 있습니다.</li>
        <li>예시 브랜드의 대비 안내: {brand.warnings.length ? brand.warnings.join(' / ') : '라이트·다크 모두 0건'}</li>
      </ul>
    </Section>
  );
}
