import * as React from 'react';
import { Button, DataGrid, type DataGridColumn } from '@idenflu/idf-ui-react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';

type Order = {id:string; item:string; partner:string; status:string; amount:number; due:string};
const partners = ['한빛상사','서해물류','대성정밀','미래전자'];
const statuses = ['접수','생산 중','출고 대기'];
const items = ['알루미늄 프레임','제어 보드','포장 상자','베어링 세트','전원 케이블','센서 모듈'];
const rows:Order[] = items.map((item,index) => ({
  id:`PO-${String(index + 1).padStart(3,'0')}`, item, partner:partners[index % partners.length],
  status:statuses[index % statuses.length], amount:(index + 3) * 180000, due:`2026-12-${String(index * 4 + 5).padStart(2,'0')}`,
}));
const money = new Intl.NumberFormat('ko-KR');
const columns:DataGridColumn<Order>[] = [
  {id:'item',header:'품목',accessor:row=>row.item,flex:2,minWidth:160,pinned:'start'},
  {id:'partner',header:'거래처',accessor:row=>row.partner,flex:1,minWidth:120},
  {id:'status',header:'상태',accessor:row=>row.status,width:120},
  {id:'amount',header:'금액',accessor:row=>row.amount,width:140,align:'end',cell:row=>`${money.format(row.amount)}원`},
  {id:'due',header:'납기일',accessor:row=>row.due,width:130},
];

type ColumnSettings = {hidden:string[]; widths:Record<string,number>};
const storageKey = 'idenflu-docs-order-columns';
const defaultHidden = ['due'];
const initialSettings:ColumnSettings = {hidden:defaultHidden,widths:{}};
/** 저장소를 쓸 수 없거나 값이 깨졌으면 처음 구성으로 시작합니다. */
function loadSettings():ColumnSettings {
  try { return {...initialSettings,...JSON.parse(localStorage.getItem(storageKey) ?? '{}')}; }
  catch { return initialSettings; }
}

export function DataGridColumnSettingsDemo() {
  const [settings,setSettings] = React.useState(loadSettings);
  const save = (next:ColumnSettings) => {
    setSettings(next);
    try { localStorage.setItem(storageKey,JSON.stringify(next)); } catch { /* 저장하지 못해도 현재 화면에는 적용합니다. */ }
  };
  return <Section id="data-grid-column-settings" numbered={false} title="열 설정 저장과 복원" description="열을 숨기거나 너비를 조절한 뒤 페이지를 새로 고치세요. 마지막에 맞춘 열 구성으로 다시 표시합니다.">
    <ExampleFrame language="tsx" label="열 설정 저장과 복원 코드" code={columnSettingsExample}>
      <DeferredExample height={300}>
        <DataGrid label="발주 데이터그리드" rows={rows} columns={columns} getRowId={row=>row.id} getRowLabel={row=>row.item}
          searchable={false} pagination={false}
          defaultHiddenColumnIds={defaultHidden} hiddenColumnIds={settings.hidden} onHiddenColumnIdsChange={hidden=>save({...settings,hidden})}
          columnWidths={settings.widths} onColumnWidthsChange={widths=>save({...settings,widths})}
          toolbarActions={<Button variant="outline" color="secondary" onClick={()=>save(initialSettings)}>처음 설정으로</Button>} />
      </DeferredExample>
      <p role="status" className="component-helper">숨긴 열: {settings.hidden.length ? settings.hidden.map(id=>columns.find(column=>column.id === id)?.header ?? id).join(', ') : '없음'} · 저장한 너비: {Object.entries(settings.widths).map(([id,width])=>`${columns.find(column=>column.id === id)?.header ?? id} ${width}px`).join(', ') || '없음'}</p>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>저장 시점</dt><dd>onHiddenColumnIdsChange는 열을 숨기거나 표시할 때, onColumnWidthsChange는 끌기를 마치거나 키를 한 번 누를 때마다 한 번씩 호출합니다. 끄는 동안과 값이 그대로일 때는 호출하지 않습니다. 저장 위치는 앱이 정합니다.</dd></div>
      <div><dt>저장하는 너비</dt><dd>조절한 열과 그 앞에 있는 flex·% 열의 현재 너비를 함께 전달하므로 같은 화면 폭에서는 복원한 배치가 같습니다. 전달하지 않은 열은 width·flex 설정을 따릅니다. 열 경계를 더블클릭하거나 Enter를 누르면 그 열만 목록에서 빠집니다.</dd></div>
      <div><dt>바뀐 열 구성</dt><dd>지금 없는 열의 ID는 화면에서 무시하고 목록에는 남겨 두므로, 열을 다시 추가하면 이전 설정을 적용합니다. 저장한 너비가 minWidth·maxWidth를 벗어나면 범위 안으로 맞춥니다.</dd></div>
      <div><dt>기본 열 복원</dt><dd>표시 열의 ‘기본 열 복원’은 숨긴 열만 defaultHiddenColumnIds로 되돌리고 너비는 유지합니다. 너비까지 되돌리려면 예제의 ‘처음 설정으로’처럼 columnWidths를 빈 객체로 바꾸세요.</dd></div>
      <div><dt>변경 거부</dt><dd>hiddenColumnIds나 columnWidths를 지정하고 콜백에서 상태를 바꾸지 않으면 이전 열 구성을 유지합니다. 초기값만 넘기려면 defaultHiddenColumnIds와 defaultColumnWidths를 사용하세요.</dd></div>
    </dl>
  </Section>;
}

export const columnSettingsExample = `import { useState } from 'react';
import { DataGrid, type DataGridColumn } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

type Order = { id: string; item: string; status: string; due: string };
type ColumnSettings = { hidden: string[]; widths: Record<string, number> };

const columns: DataGridColumn<Order>[] = [
  { id: 'item', header: '품목', accessor: row => row.item, flex: 2, minWidth: 160 },
  { id: 'status', header: '상태', accessor: row => row.status, width: 120 },
  { id: 'due', header: '납기일', accessor: row => row.due, width: 130 },
];
const storageKey = 'order-columns';
const defaultHidden = ['due'];

function loadSettings(): ColumnSettings {
  const initial = { hidden: defaultHidden, widths: {} };
  try { return { ...initial, ...JSON.parse(localStorage.getItem(storageKey) ?? '{}') }; }
  catch { return initial; }
}

export function OrderGrid({ rows }: { rows: Order[] }) {
  const [settings, setSettings] = useState(loadSettings);
  const save = (next: ColumnSettings) => {
    setSettings(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* 저장 공간 없음 */ }
  };

  return <DataGrid label="발주 목록" rows={rows} columns={columns} getRowId={row => row.id}
    defaultHiddenColumnIds={defaultHidden}
    hiddenColumnIds={settings.hidden}
    onHiddenColumnIdsChange={hidden => save({ ...settings, hidden })}
    columnWidths={settings.widths}
    onColumnWidthsChange={widths => save({ ...settings, widths })} />;
}`;
