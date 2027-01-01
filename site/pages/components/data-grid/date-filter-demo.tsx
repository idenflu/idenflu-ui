import * as React from 'react';
import { DataGrid, type DataGridColumn, type DataGridFilters } from '@idenflu/idf-ui-react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import { ProjectStatusChip } from '../../../status-definitions';

type Inspection = { id: string; name: string; status: string; due: string | null; savedAt: string };
const rows: Inspection[] = [
  { id: 'date-1', name: '컨베이어 점검', status: '완료', due: '2026-12-01', savedAt: '2026-11-30T15:20:00Z' },
  { id: 'date-2', name: '압축기 부품 교체', status: '진행 중', due: '2026-12-10', savedAt: '2026-12-09T01:10:00Z' },
  { id: 'date-3', name: '배전반 온도 측정', status: '진행 중', due: '2026-12-24', savedAt: '2026-12-11T08:45:00Z' },
  { id: 'date-4', name: '냉각수 배관 세척', status: '준비 중', due: '2027-01-05', savedAt: '2026-12-12T23:30:00Z' },
  { id: 'date-5', name: '예비 부품 목록 정리', status: '준비 중', due: null, savedAt: '2026-12-14T02:00:00Z' },
];
const seoulDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });
const columns: DataGridColumn<Inspection>[] = [
  { id: 'name', header: '점검 작업', accessor: row => row.name, flex: 1, minWidth: 180, filter: 'text' },
  { id: 'status', header: '상태', accessor: row => row.status, width: 130, filter: 'select',
    filterOptions: ['준비 중', '진행 중', '완료'].map(value => ({ value, label: value })), cell: row => <ProjectStatusChip value={row.status} /> },
  { id: 'due', header: '마감일', accessor: row => row.due, width: 280, filter: 'date', cell: row => row.due ?? '미정' },
  { id: 'savedAt', header: '저장일', accessor: row => seoulDay.format(new Date(row.savedAt)), width: 170, filter: 'date' },
];

export function DataGridDateFilterDemo() {
  const [filters, setFilters] = React.useState<DataGridFilters>({ due: { min: '2026-12-01', max: '2026-12-31' } });
  return <Section id="data-grid-date-filter" numbered={false} title="날짜 기간 필터" className="site-grid-reference"
    description="열에 filter: 'date'를 지정하면 시작일과 종료일을 포함한 기간으로 찾습니다. 한쪽만 입력하면 그날부터 또는 그날까지의 행을 표시합니다.">
    <ExampleFrame language="tsx" label="날짜 기간 필터 코드" code={dateFilterCode}>
      <DeferredExample height={420}>
        <DataGrid label="기간 필터 데이터그리드" rows={rows} columns={columns}
          getRowId={row => row.id} getRowLabel={row => row.name}
          filters={filters} onFiltersChange={setFilters} searchLabel="점검 작업 검색" pagination={false} />
      </DeferredExample>
    </ExampleFrame>
    <ul>
      <li>필터 값은 number와 같은 {'{ min, max }'} 형식이며 YYYY-MM-DD 날짜를 담습니다. 입력하지 않은 쪽은 키를 생략합니다.</li>
      <li>열 너비가 약 270px보다 좁으면 두 입력을 위아래로 놓습니다. 날짜가 모두 보이려면 150px 이상으로 지정합니다.</li>
      <li>accessor가 반환한 값의 앞부분에 적힌 연월일만 비교합니다. 2026-12-24T23:30:00Z는 어느 시간대에서나 12월 24일입니다.</li>
      <li>저장한 시각을 특정 지역의 날짜로 찾거나 Date 객체를 쓸 때는 저장일 열처럼 accessor에서 날짜 문자열로 바꿉니다.</li>
      <li>값이 비었거나 날짜가 아닌 행은 기간을 지정하면 표시하지 않습니다.</li>
    </ul>
  </Section>;
}

const dateFilterCode = `import { useState } from 'react';
import { DataGrid, type DataGridColumn, type DataGridFilters } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

type Inspection = { id: string; name: string; due: string | null; savedAt: string };
const rows: Inspection[] = [
  { id: '1', name: '컨베이어 점검', due: '2026-12-01', savedAt: '2026-11-30T15:20:00Z' },
  { id: '2', name: '배전반 온도 측정', due: '2026-12-24', savedAt: '2026-12-11T08:45:00Z' },
  { id: '3', name: '예비 부품 목록 정리', due: null, savedAt: '2026-12-14T02:00:00Z' },
];

// sv-SE는 날짜를 YYYY-MM-DD로 표시합니다. 저장 시각을 한국 날짜로 바꿉니다.
const seoulDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });
const columns: DataGridColumn<Inspection>[] = [
  { id: 'name', header: '점검 작업', accessor: row => row.name, flex: 1, minWidth: 180, filter: 'text' },
  { id: 'due', header: '마감일', accessor: row => row.due, width: 280, filter: 'date' },
  { id: 'savedAt', header: '저장일', accessor: row => seoulDay.format(new Date(row.savedAt)),
    width: 170, filter: 'date' },
];

export function InspectionGrid() {
  const [filters, setFilters] = useState<DataGridFilters>({
    due: { min: '2026-12-01', max: '2026-12-31' },
  });
  return <DataGrid label="점검 작업" rows={rows} columns={columns}
    getRowId={row => row.id} getRowLabel={row => row.name}
    filters={filters} onFiltersChange={setFilters} />;
}`;
