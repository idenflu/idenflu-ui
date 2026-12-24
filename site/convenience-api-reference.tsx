import * as React from 'react';
import { Table, TableContainer, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from '@idenflu/idf-ui-react';
import { CodeExample } from './components/CodeExample';
import { Section } from './components/Section';

export type PropertyRow = readonly [name: string, type: string, initial: string, description: string];

export function ApiTable({ title, rows }: { title: string; rows: readonly PropertyRow[] }) {
  return <TableContainer label={title} className="site-convenience-api-table">
    <Table size="sm">
      <caption className="sr-only">{title}: 속성, 타입, 기본값과 설명</caption>
      <TableHeader><TableRow><TableHeaderCell scope="col">속성</TableHeaderCell><TableHeaderCell scope="col">타입</TableHeaderCell><TableHeaderCell scope="col">기본값</TableHeaderCell><TableHeaderCell scope="col">설명</TableHeaderCell></TableRow></TableHeader>
      <TableBody>{rows.map(([name, type, initial, description]) => <TableRow key={name}>
        <TableHeaderCell scope="row"><code>{name}</code></TableHeaderCell><TableCell><code>{type}</code></TableCell><TableCell><code>{initial}</code></TableCell><TableCell>{description}</TableCell>
      </TableRow>)}</TableBody>
    </Table>
  </TableContainer>;
}

const hiddenLabelProps: readonly PropertyRow[] = [
  ['label', 'TextField: ReactNode / Select 계열: string', '필수', '입력의 이름입니다. hideLabel을 켜도 전달해야 하며 스크린 리더에 계속 연결됩니다.'],
  ['hideLabel', 'boolean', 'false', '화면에서 라벨과 라벨 여백을 숨깁니다. 모든 필드와 Checkbox·Radio·Switch에서 지원합니다.'],
  ['labelPosition', "'top' | 'left'", "'top'", 'TextField의 보이는 라벨 위치입니다. hideLabel이 true이면 좌측 라벨 공간도 제거합니다.'],
];

const hiddenLabelCode = `import { useState } from 'react';
import {
  MultiSelect, SearchSelect, Select, TextField,
} from '@idenflu/idf-ui-react';
import { SearchIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

const teams = [
  { value: 'design', label: '디자인' },
  { value: 'development', label: '개발' },
];
const statuses = [
  { value: 'all', label: '전체 상태' },
  { value: 'active', label: '진행 중' },
  { value: 'done', label: '완료' },
];

export function ProjectFilters() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [ownerTeam, setOwnerTeam] = useState('');

  return <div style={{ display: 'grid', gap: 16 }}>
    <div role="group" aria-label="프로젝트 필터" style={{
      display: 'flex', flexWrap: 'wrap', alignItems: 'start', gap: 8,
    }}>
      <TextField label="프로젝트 검색" hideLabel type="search"
        placeholder="프로젝트 검색" value={query}
        onChange={event => setQuery(event.target.value)}
        prefix={<SearchIcon />} prefixDecorative />
      <Select label="프로젝트 상태" hideLabel options={statuses}
        value={status} onValueChange={setStatus} />
      <MultiSelect label="참여 팀" hideLabel options={teams}
        placeholder="참여 팀" value={selectedTeams}
        onValueChange={setSelectedTeams} />
    </div>
    <SearchSelect label="담당 팀 검색" hideLabel options={teams}
      placeholder="담당 팀 검색" value={ownerTeam}
      onValueChange={setOwnerTeam} />
    <p>검색어: {query || '없음'} · 상태: {status}
      · 참여 팀: {selectedTeams.length}개 · 담당 팀: {ownerTeam || '없음'}</p>
  </div>;
}`;

export function HiddenLabelReference({ kind = 'text-field' }: { kind?: 'text-field' | 'select' }) {
  return <Section id={`${kind}-hide-label-api`} title="숨김 라벨 API" description="주변 제목과 플레이스홀더로 입력 목적이 충분히 보이는 툴바에서 사용합니다. 플레이스홀더와 별개로 label은 항상 제공합니다.">
    <ApiTable title="숨김 라벨 속성" rows={hiddenLabelProps} />
    {kind === 'text-field' && <p className="component-helper">TextField의 type="search"는 검색어가 있을 때 공통 지우기 버튼을 표시합니다. 클릭하면 onChange로 빈 문자열을 전달하고 입력에 포커스합니다. readOnly·disabled에서는 숨기며, action을 지정하면 사용자 버튼을 우선합니다.</p>}
    <CodeExample title="검색과 필터에 hideLabel 적용">{hiddenLabelCode}</CodeExample>
  </Section>;
}

export function MultiSelectTagReference() {
  return <Section id="select-tag-summary-api" title="복수 선택 축약 API" description="표시만 축약하며 실제 선택값과 폼 제출값은 그대로 유지합니다. +N개 버튼으로 옵션을 열어 숨겨진 항목도 선택·해제할 수 있습니다.">
    <ApiTable title="복수 선택 표시 속성" rows={[
      ['presentation', "'default' | 'inline'", "'default'", '기본은 선택한 라벨을 한 줄로 표시하며, inline은 제거 가능한 태그를 표시합니다.'],
      ['maxVisibleTags', "number | 'responsive'", "'responsive'", '태그형은 가용 너비에 맞춰 자동으로 +N개를 표시합니다. 0 이상 정수는 최대 표시 개수를 제한합니다. 너비가 부족하면 더 적게 표시하며, 0은 개수만 표시합니다.'],
      ['maxVisibleLabels', 'number', 'undefined', '기본 문자열 표시에서 보이는 라벨 수를 제한하고 나머지는 외 N개로 요약합니다. 태그형에는 maxVisibleTags를 사용합니다.'],
    ]} />
    <p className="component-helper">입력 높이와 너비는 선택 수에 따라 바뀌지 않습니다. 창 너비·크기 토큰·글자 크기가 바뀌면 표시 태그 수를 다시 계산합니다. 남은 개수는 선택된 라벨의 원래 순서를 따릅니다.</p>
  </Section>;
}

const popupPlacementProps: readonly PropertyRow[] = [
  ['placement', "'bottom-start' | 'bottom' | 'bottom-end'", "'bottom-start'", '패널을 트리거 아래의 시작점, 가운데, 끝점에 맞춥니다. 아래 공간이 부족하고 위에 공간이 있으면 위로 엽니다. Popover와 DropdownMenu에서 지원합니다.'],
];

export const popoverAlignCode = `import { useState } from 'react';
import { Box, Button, Checkbox, Popover } from '@idenflu/idf-ui-react';

type Placement = 'bottom-start' | 'bottom' | 'bottom-end';

function PlacedPopover({ placement }: { placement: Placement }) {
  const [open, setOpen] = useState(false);
  const [showDescription, setShowDescription] = useState(true);

  return <Popover trigger={<Button variant="outline">{placement}</Button>} label={\`\${placement} 표시 설정\`}
    placement={placement} open={open} onOpenChange={setOpen}>
    <Box display="grid" gap={12} justifyItems="start">
      <strong>표시 설정</strong>
      <Checkbox label="설명 표시" checked={showDescription}
        onChange={event => setShowDescription(event.target.checked)} />
      <Button onClick={() => setOpen(false)}>적용</Button>
    </Box>
  </Popover>;
}

// -start와 -end는 글의 방향을 따르므로 RTL에서는 시작과 끝이 바뀝니다.
export function PlacedPopovers() {
  return <Box display="flex" flexWrap="wrap" gap={8}>
    <PlacedPopover placement="bottom-start" />
    <PlacedPopover placement="bottom" />
    <PlacedPopover placement="bottom-end" />
  </Box>;
}`;

export const menuAlignCode = `import { useState } from 'react';
import { Box, Button, DropdownMenu, DropdownMenuItem } from '@idenflu/idf-ui-react';
import { ListIcon, GridIcon, CalendarIcon } from '@idenflu/idf-ui-react/icons';

const placements = ['bottom-start', 'bottom', 'bottom-end'] as const;

// -start와 -end는 글의 방향을 따르므로 RTL에서는 시작과 끝이 바뀝니다.
export function PlacedMenus() {
  const [view, setView] = useState('목록 보기');

  return <Box display="grid" gap={12}>
    <Box display="flex" flexWrap="wrap" gap={8}>
      {placements.map(placement => (
        <DropdownMenu key={placement} trigger={<Button variant="outline">{placement}</Button>}
          label={\`\${placement} 보기 방식\`} placement={placement} onSelect={setView}>
          <DropdownMenuItem value="목록 보기" icon={<ListIcon />}>목록 보기</DropdownMenuItem>
          <DropdownMenuItem value="격자 보기" icon={<GridIcon />}>격자 보기</DropdownMenuItem>
          <DropdownMenuItem value="캘린더 보기" icon={<CalendarIcon />}>캘린더 보기</DropdownMenuItem>
        </DropdownMenu>
      ))}
    </Box>
    <p role="status">선택한 보기: {view}</p>
  </Box>;
}`;

export function PopupPlacementReference({ kind = 'popover' }: { kind?: 'popover' | 'menu' }) {
  return <Section id={`${kind}-align-api`} title="팝업 정렬 API" description="값은 공개 타입 Placement의 어휘를 따르며 컴포넌트마다 지원하는 값만 받습니다. -start와 -end는 글의 방향을 따릅니다. RTL에서는 시작과 끝이 바뀌며, 팝업이 화면의 가로 경계를 벗어나면 위치를 자동으로 보정합니다.">
    <ApiTable title={`${kind === 'popover' ? 'Popover' : 'DropdownMenu'} 정렬 속성`} rows={popupPlacementProps} />
  </Section>;
}
