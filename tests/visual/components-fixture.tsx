// Visual regression sample. It uses only public package exports and is type
// checked by tests/visual-fixture.test.mjs before screenshots are compared.
import { createRoot } from 'react-dom/client';
import { Badge, Button, DataGrid, DatePicker, NumberField, Select, TextField, TimePicker, type BadgeColor, type DataGridColumn } from '@idenflu/idf-ui-react';

type Project = { id: string; name: string; status: string; owner: string };

const columns: DataGridColumn<Project>[] = [
  { id: 'name', header: '프로젝트', width: 472, accessor: row => row.name },
  { id: 'status', header: '상태', width: 236, accessor: row => row.status, cell: row => <Badge color="primary">{row.status}</Badge> },
  { id: 'owner', header: '담당자', width: 236, accessor: row => row.owner },
];
const rows: Project[] = [
  { id: '1', name: '디자인 시스템', status: '진행 중', owner: '김민수' },
  { id: '2', name: '컴포넌트 가이드', status: '검토 중', owner: '이서연' },
];
const badgeColors: BadgeColor[] = ['neutral', 'primary', 'success', 'warning', 'danger'];

createRoot(document.getElementById('fixture')!).render(<main id="sheet">
  <header className="sheet-header">
    <div><h1>컴포넌트 시각 기준</h1><p>제목과 작업, 입력과 목록을 함께 확인합니다.</p></div>
    <Button variant="outline">보조 작업</Button>
  </header>
  <section><h2>작업과 상태</h2><div className="row">
    <Button>저장</Button><Button variant="outline">취소</Button><Button color="danger" variant="outline">삭제</Button><Button disabled>처리 불가</Button>
  </div><div className="row">{badgeColors.map(color => <Badge key={color} color={color} variant="fill">{color}</Badge>)}</div></section>
  <section><h2>입력과 선택</h2><div className="fields">
    <TextField label="프로젝트명" defaultValue="디자인 시스템" helperText="이름을 입력하세요." />
    <TextField label="검증 오류" defaultValue="" error="필수 입력입니다." />
    <Select label="담당 팀" defaultValue="design" options={[{ value: 'design', label: '프로덕트 디자인' }, { value: 'dev', label: '플랫폼 개발' }]} />
    <NumberField label="진행률" defaultValue="72" min="0" max="100" unit="%" />
    <DatePicker label="마감일" defaultValue="2026-11-12" />
    <TimePicker label="알림 시간" defaultValue="09:30" disabled />
  </div></section>
  <section><h2>목록</h2><DataGrid label="프로젝트 목록" columns={columns} rows={rows} getRowId={row => row.id} pagination={false} searchable={false} /></section>
</main>);
