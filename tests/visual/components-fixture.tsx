// Visual regression sample. It uses only public package exports and is type
// checked by tests/visual-fixture.test.mjs before screenshots are compared.
import { createRoot } from 'react-dom/client';
import { BellCheckIcon, BellFillIcon } from '@idenflu/idf-ui-react/icons';
import { Icon } from '@idenflu/idf-ui-react/icons/dynamic';
import { Alert, AlertDescription, AlertTitle, Badge, Button, Card, CardDescription, CardFooter, CardLabel, CardTitle, DataGrid, DatePicker, NumberField, Popover, Select, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow, TextField, TimePicker, GanttChart, KanbanBoard, RichTextEditor, type AlertSeverity, type BadgeColor, type DataGridColumn, type GanttChartTask, type KanbanBoardCard, type KanbanBoardColumn, type RichTextDocument } from '@idenflu/idf-ui-react';

type Project = { id: string; name: string; status: string; owner: string };

const columns: DataGridColumn<Project>[] = [
  { id: 'name', header: '프로젝트', width: 472, accessor: row => row.name },
  { id: 'status', header: '상태', width: 236, accessor: row => row.status, cell: row => <Badge color="info">{row.status}</Badge> },
  { id: 'owner', header: '담당자', width: 236, accessor: row => row.owner },
];
const rows: Project[] = [
  { id: '1', name: '디자인 시스템', status: '진행 중', owner: '김민수' },
  { id: '2', name: '컴포넌트 가이드', status: '검토 중', owner: '이서연' },
];
const badgeColors: BadgeColor[] = ['neutral', 'primary', 'success', 'warning', 'danger'];
const alerts: { severity: AlertSeverity; title: string; description: string }[] = [
  { severity: 'info', title: '안내', description: '점검은 매주 금요일 18시에 시작합니다.' },
  { severity: 'success', title: '완료', description: '설비 점검 결과를 저장했습니다.' },
  { severity: 'warning', title: '주의', description: '점검 기한이 3일 남았습니다.' },
  { severity: 'danger', title: '오류', description: '센서 응답이 없어 점검을 완료하지 못했습니다.' },
];
const statuses = [
  ['neutral', '대기'], ['info', '진행 중'], ['success', '완료'], ['warning', '주의'], ['danger', '오류'],
] as const satisfies ReadonlyArray<[BadgeColor, string]>;
const selectionRows: Project[] = [
  { id: '1', name: '컨베이어 A 라인', status: '완료', owner: '김민수' },
  { id: '2', name: '컨베이어 B 라인', status: '주의', owner: '이서연' },
  { id: '3', name: '포장 설비', status: '오류', owner: '박지훈' },
];
const statusColor: Record<string, BadgeColor> = { 완료: 'success', 주의: 'warning', 오류: 'danger' };
const selectionColumns: DataGridColumn<Project>[] = [
  { id: 'name', header: '설비', width: 450, accessor: row => row.name },
  { id: 'status', header: '상태', width: 220, accessor: row => row.status, cell: row => <Badge color={statusColor[row.status]}>{row.status}</Badge> },
  { id: 'owner', header: '담당자', width: 220, accessor: row => row.owner },
];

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

// Separate from the baseline sheets so both renderers can be compared in one screenshot.
createRoot(document.getElementById('icons')!).render(<div className="row">
  <BellCheckIcon size={24} /><Icon name="bell-check" size={24} />
  <BellFillIcon size={24} /><Icon name="bell" variant="fill" size={24} />
</div>);

// States that color changes affect most. Focus and open popups are set by the test.
createRoot(document.getElementById('states')!).render(<main id="state-sheet">
  <h1>상태 시각 기준</h1>
  <section id="status-cues"><h2>의미별 상태</h2>
    <div className="stack">{alerts.map(alert => <Alert key={alert.severity} severity={alert.severity}>
      <AlertTitle>{alert.title}</AlertTitle><AlertDescription>{alert.description}</AlertDescription>
    </Alert>)}</div>
    <div className="row">{statuses.map(([color, label]) => <Badge key={color} color={color}>{label}</Badge>)}</div>
    <DataGrid label="설비 점검" columns={selectionColumns} rows={selectionRows} getRowId={row => row.id} getRowLabel={row => row.name}
      selectable defaultSelectedRowIds={['2']} selectionActions={<Button size="sm" variant="outline">점검 요청</Button>}
      toolbarActions={<Button size="sm">설비 추가</Button>} pagination={false} searchable={false} defaultDensity="compact" />
  </section>
  <section id="control-states"><h2>기본, 포커스, 오류</h2>
    <div className="row"><Button>저장</Button><Button variant="outline">취소</Button><Button color="danger" variant="outline">삭제</Button></div>
    <div className="fields">
      <TextField label="설비명" defaultValue="컨베이어 A 라인" />
      <TextField label="점검 주기" defaultValue="0" error="1일 이상 입력하세요." />
      <Select label="담당 팀" defaultValue="ops" options={[{ value: 'ops', label: '설비 운영' }, { value: 'qa', label: '품질 관리' }]} />
      <NumberField label="허용 오차" defaultValue="120" unit="%" max="100" error="100% 이하로 입력하세요." />
    </div>
  </section>
  <section id="surfaces"><h2>표면</h2>
    <div className="surface-row">
      <Card><CardLabel>설비</CardLabel><CardTitle>컨베이어 A 라인</CardTitle><CardDescription>다음 점검은 12월 23일입니다.</CardDescription>
        <CardFooter><Button size="sm" variant="outline">상세 보기</Button></CardFooter></Card>
      <Popover label="점검 메모" placement="bottom-start" trigger={<Button variant="outline">점검 메모</Button>}>
        <p className="popover-copy">센서 교체 후 다시 측정합니다.</p>
      </Popover>
    </div>
  </section>
</main>);

type Budget = { id: string; name: string; owner: string; progress: string; budget: string };
const budgets: Budget[] = [
  { id: '1', name: '디자인 시스템 v2', owner: '김민수', progress: '72%', budget: '1,250,000원' },
  { id: '2', name: '모바일 앱 온보딩', owner: '이서연', progress: '90%', budget: '860,000원' },
  { id: '3', name: '파트너 포털', owner: '박지훈', progress: '48%', budget: '0원' },
];
const budgetColumns: DataGridColumn<Budget>[] = [
  { id: 'name', header: '프로젝트', flex: 1, minWidth: 140, accessor: row => row.name },
  { id: 'owner', header: '담당자', width: 92, minWidth: 92, accessor: row => row.owner },
  { id: 'progress', header: '진행률', width: 92, minWidth: 92, align: 'end', accessor: row => row.progress },
  { id: 'budget', header: '예산', width: 130, align: 'end', accessor: row => row.budget },
];
const lineCombinations = [
  { title: '기본', lines: {} },
  { title: '열 구분선만', lines: { showColumnDividers: true } },
  { title: '좌우 외곽선만', lines: { showSideBorders: true } },
  { title: '두 옵션 모두', lines: { showColumnDividers: true, showSideBorders: true } },
];

// The four line combinations of Table and DataGrid, on the same rows.
createRoot(document.getElementById('lines')!).render(<main id="lines-sheet">
  <h1>표 구분선 시각 기준</h1>
  {lineCombinations.map(({ title, lines }) => <section key={title}><h2>{title}</h2><div className="line-row">
    <Table aria-label={`${title} 표`} {...lines}>
      <TableHeader><TableRow>{budgetColumns.map(({ id, header, align }) => <TableHeaderCell key={id} scope="col" style={{ textAlign: align }}>{header}</TableHeaderCell>)}</TableRow></TableHeader>
      <TableBody>{budgets.map(row => <TableRow key={row.id}>{budgetColumns.map(({ id, align, accessor }) => <TableCell key={id} style={{ textAlign: align }}>{accessor(row)}</TableCell>)}</TableRow>)}</TableBody>
    </Table>
    <DataGrid label={`${title} 그리드`} columns={budgetColumns} rows={budgets} getRowId={row => row.id} pagination={false} searchable={false} defaultDensity="compact" {...lines} />
  </div></section>)}
</main>);

// Rendered only when the page has #boards, so the reviewed sheets above keep their size.
const boards = document.getElementById('boards');
const tasks: GanttChartTask[] = [
  { id: 'design', name: '화면 설계', start: '2026-03-02', end: '2026-03-06', progress: 40, status: 'normal' },
  { id: 'build', name: '컴포넌트 구현', start: '2026-03-09', end: '2026-03-18', status: 'delayed', dependsOn: ['design'] },
  { id: 'review', name: '접근성 검수', start: '2026-03-19', end: '2026-03-20', status: 'done' },
];
const boardColumns: KanbanBoardColumn[] = [
  { id: 'todo', title: '할 일', color: 'neutral' },
  { id: 'doing', title: '진행 중', color: 'info' },
  { id: 'done', title: '완료', color: 'success' },
];
const boardCards: KanbanBoardCard[] = [
  { id: '1', columnId: 'todo', title: '점검 양식 정리' },
  { id: '2', columnId: 'todo', title: '센서 교체 일정을 현장 담당자와 다시 확인하고 결과를 기록합니다' },
  { id: '3', columnId: 'doing', title: '설비 데이터 연결' },
  { id: '4', columnId: 'done', title: '권한 검토' },
];
const richDocument: RichTextDocument = { blocks: [
  { type: 'heading', level: 2, content: [{ text: '점검 결과' }] },
  { type: 'paragraph', content: [{ text: '센서를 교체하고 ' }, { text: '점검 기록', link: '#record' }, { text: '을 갱신했습니다.' }] },
  { type: 'listItem', list: 'bullet', depth: 0, content: [{ text: '압력 정상' }] },
] };
if (boards) createRoot(boards).render(<main id="board-sheet">
  <h1>업무 화면 시각 기준</h1>
  <section id="gantt-sample"><GanttChart label="작업 일정" tasks={tasks} today={null} /></section>
  <section id="kanban-sample"><KanbanBoard label="작업 현황" columns={boardColumns} defaultCards={boardCards} collapsible /></section>
  <section id="rich-sample"><RichTextEditor label="작업 내용" defaultValue={richDocument} rows={5} /></section>
</main>);
