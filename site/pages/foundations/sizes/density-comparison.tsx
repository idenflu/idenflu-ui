import * as React from 'react';
import {
  Box, Button, Card, CardFooter, CardTitle, DataGrid, Table, TableBody, TableCell,
  TableContainer, TableHeader, TableHeaderCell, TableRow, TextField,
} from '@idenflu/idf-ui-react';
import { createDensityCss, type ScreenDensity } from '@idenflu/idf-ui-react/theme';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';

const densities: readonly { value: ScreenDensity; label: string }[] = [
  { value: 'compact', label: '조밀' },
  { value: 'default', label: '기본' },
  { value: 'comfortable', label: '여유' },
];
const rows = [
  { id: 'spring', name: '봄 기획전', owner: '김하늘' },
  { id: 'members', name: '멤버십', owner: '이바다' },
];
const columns = [
  { id: 'name', header: '프로젝트', width: 104, accessor: (row: (typeof rows)[number]) => row.name },
  { id: 'owner', header: '담당자', width: 96, accessor: (row: (typeof rows)[number]) => row.owner },
];

/** 720px 영역, 16px 루트 글자에서 잰 값입니다. 화살표는 DataGrid 머리글의 이전 값과 현재 값입니다. */
const measured: readonly (readonly [item: string, compact: string, base: string, comfortable: string])[] = [
  ['md 버튼·입력 높이', '32px', '36px', '40px'],
  ['size="sm" / "lg" 높이', '28 / 36px', '32 / 40px', '36 / 44px'],
  ['라벨·도움말·오류 사이', '3px', '4px', '5px'],
  ['--ids-space-03으로 둔 필드 사이', '9px', '12px', '15px'],
  ['카드 안쪽 여백, 버튼 영역 위 간격', '18px', '24px', '30px'],
  ['카드 버튼 사이', '6px', '8px', '10px'],
  ['FilterBar 줄 간격 / 높이', '9 / 88px', '12 / 96px', '15 / 104px'],
  ['Table 머리글 / 행', '35 / 35px', '39 / 39px', '43 / 43px'],
  ['DataGrid 머리글 / 행', '48 → 44 / 35px', '48 / 39px', '48 → 52 / 43px'],
  ['DataGrid density="compact" 머리글 / 행', '40 → 36 / 29px', '40 / 31px', '40 → 44 / 33px'],
  ['DataGrid 도구 모음 높이(여백·간격)', '52px (12px)', '64px (16px)', '76px (20px)'],
  ['DataGrid 페이지 영역 높이', '50px', '60px', '70px'],
];

function ComparisonPanel({ density, label }: { density: ScreenDensity; label: string }) {
  const [saved, setSaved] = React.useState('');
  const [name, setName] = React.useState('');
  const [failed, setFailed] = React.useState(true);
  return (
    <section
      aria-label={`${label} 밀도`}
      data-screen-density={density}
      data-density-compare={density}
      style={{ display: 'grid', gap: 'var(--ids-space-03)', gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0 }}
    >
      <h3 className="site-example-title">{`${label} · ${density}`}</h3>
      <form
        noValidate
        aria-label={`${label} 등록`}
        style={{ display: 'grid', gap: 'var(--ids-space-03)', gridTemplateColumns: 'minmax(0, 1fr)' }}
        onSubmit={(event) => {
          event.preventDefault();
          setFailed(!name.trim());
          setSaved(name.trim() ? `${name.trim()} 저장` : '');
        }}
      >
        <TextField
          label="외부 협력사와 함께 확인할 프로젝트의 긴 이름"
          helperText="목록과 알림에 표시합니다."
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={failed && !name.trim() ? '프로젝트 이름을 입력해 주세요. 공백만으로는 저장할 수 없습니다.' : undefined}
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ids-space-02)' }}>
          <Button type="submit">저장</Button>
          <Button type="button" variant="outline" color="secondary" onClick={() => { setName(''); setFailed(false); setSaved(''); }}>
            비우기
          </Button>
          <Button type="button" variant="ghost" size="sm">이전 값</Button>
        </div>
        <p className="site-caption" role="status">{saved}</p>
      </form>
      <Card>
        <CardTitle as="h4">이번 주 요약</CardTitle>
        <p style={{ margin: 0 }}>진행 중 2건, 완료 5건</p>
        <CardFooter>
          <Button variant="outline">자세히</Button>
        </CardFooter>
      </Card>
      <DataGrid
        label={`${label} 프로젝트`}
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        selectable
        defaultSelectedRowIds={['spring']}
        pagination={false}
      />
    </section>
  );
}

const comparisonCode = `import '@idenflu/idf-ui-react/styles.css';
import { createDensityCss } from '@idenflu/idf-ui-react/theme';

const densityCss = createDensityCss();

export function Screens({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{densityCss}</style>
      {(['compact', 'default', 'comfortable'] as const).map(density => (
        // 필드와 버튼 사이도 간격 변수를 쓰면 영역의 밀도를 따릅니다.
        <section key={density} data-screen-density={density} style={{ display: 'grid', gap: 'var(--ids-space-03)' }}>
          {children}
        </section>
      ))}
    </>
  );
}`;

export function DensityComparison() {
  return (
    <Section
      id="sizes-density-compare"
      title="화면 밀도 비교"
      description="같은 입력, 버튼, 카드와 목록을 세 밀도로 나란히 놓았습니다. 밀도를 지정하지 않은 화면은 기본과 같습니다."
    >
      <ExampleFrame language="tsx" label="밀도 비교 코드" code={comparisonCode}>
        <style>{createDensityCss()}</style>
        <Box display="grid" gap="var(--ids-space-06)" gridTemplateColumns="repeat(auto-fit, minmax(min(100%, 240px), 1fr))" alignItems="start">
          {densities.map((item) => (
            <ComparisonPanel key={item.value} density={item.value} label={item.label} />
          ))}
        </Box>
        <TableContainer label="밀도별 측정값" className="site-convenience-api-table">
          <Table size="sm">
            <caption className="sr-only">밀도별 측정값: 항목, 조밀, 기본, 여유</caption>
            <TableHeader>
              <TableRow>
                {['항목', 'compact', 'default · 미지정', 'comfortable'].map((header) => (
                  <TableHeaderCell key={header} scope="col">{header}</TableHeaderCell>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {measured.map(([item, ...values]) => (
                <TableRow key={item}>
                  <TableHeaderCell scope="row">{item}</TableHeaderCell>
                  {values.map((value, index) => <TableCell key={densities[index].value}>{value}</TableCell>)}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </ExampleFrame>
      <p className="site-caption">
        720px 영역과 16px 루트 글자에서 잰 값입니다. 화살표는 DataGrid 머리글이 고정 높이에서 컨트롤 기준 높이를 따르게 바꾼 값입니다.
      </p>
    </Section>
  );
}
