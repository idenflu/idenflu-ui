import * as React from 'react';
import { Button, Chip, DataGrid, type DataGridColumn } from '@idenflu/idf-ui-react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';

type StatusCode = 'A'|'I'|'R';
type Equipment = {id:string; name:string; status:StatusCode; price:number|null};
const statusNames:Record<StatusCode,string> = {A:'사용',I:'중지',R:'수리 중'};
const statusColors = {A:'success',I:'neutral',R:'warning'} as const;
const rows:Equipment[] = [
  {id:'EQ-01',name:'라벨 프린터',status:'A',price:420000},
  {id:'EQ-02',name:'바코드 스캐너',status:'I',price:0},
  {id:'EQ-03',name:'포장기',status:'R',price:3800000},
  {id:'EQ-04',name:'전자저울',status:'A',price:null},
];
const money = new Intl.NumberFormat('ko-KR');

export function DataGridExportValuesDemo() {
  const [notice,setNotice] = React.useState('CSV와 Excel에는 상태 코드 대신 이름을 저장하고 작업 열은 저장하지 않습니다.');
  const columns:DataGridColumn<Equipment>[] = [
    {id:'name',header:'장비',accessor:row=>row.name,flex:1,minWidth:160},
    {id:'status',header:'상태',accessor:row=>row.status,exportAccessor:row=>statusNames[row.status],width:140,
      cell:row=><Chip color={statusColors[row.status]}>{statusNames[row.status]}</Chip>,
      filter:'select',filterOptions:(['A','I','R'] as const).map(value=>({value,label:statusNames[value]}))},
    {id:'price',header:'구입 금액',accessor:row=>row.price,width:150,align:'end',cell:row=>row.price === null ? '미정' : `${money.format(row.price)}원`},
    {id:'action',header:'작업',accessor:()=>null,exportable:false,sortable:false,width:110,
      cell:row=><Button size="sm" variant="outline" color="secondary" aria-label={`${row.name} 점검 요청`} onClick={()=>setNotice(`${row.name}의 점검을 요청했습니다.`)}>점검</Button>},
  ];
  return <Section id="data-grid-export-values" numbered={false} title="코드값을 이름으로 내보내기" description="상태는 코드 A·I·R로 정렬하고 필터하며, 화면과 파일에는 이름을 표시합니다. 버튼만 있는 작업 열은 파일에서 제외합니다.">
    <ExampleFrame language="tsx" label="코드값을 이름으로 내보내기 코드" code={exportValuesExample}>
      <DeferredExample height={320}>
        <DataGrid label="장비 데이터그리드" rows={rows} columns={columns} getRowId={row=>row.id} getRowLabel={row=>row.name}
          selectable searchable={false} pagination={false}
          exportable exportFormats={['csv','xlsx']} exportFileName="equipment.csv" />
      </DeferredExample>
      <p role="status" className="component-helper">{notice}</p>
    </ExampleFrame>
    <dl className="detail-list">
      <div><dt>저장 값</dt><dd>exportAccessor가 있으면 그 값을, 없으면 accessor 값을 저장합니다. 전체와 선택한 행, CSV와 Excel에 같은 규칙을 적용합니다. cell은 화면에만 사용합니다.</dd></div>
      <div><dt>숫자와 빈 값</dt><dd>number를 반환하면 0과 음수도 숫자로 저장하고, null과 undefined는 빈 셀로 저장합니다. ‘3,800,000원’처럼 문자열을 반환하면 Excel에서 합계를 낼 수 없습니다.</dd></div>
      <div><dt>수식 문자열</dt><dd>=, +, -, @로 시작하는 문자열은 CSV에서 앞에 작은따옴표를 붙이고 Excel에서는 텍스트 셀로 저장하므로 수식으로 실행되지 않습니다.</dd></div>
    </dl>
  </Section>;
}

export const exportValuesExample = `import { Button, DataGrid, type DataGridColumn } from '@idenflu/idf-ui-react';
import '@idenflu/idf-ui-react/styles.css';

type Equipment = { id: string; name: string; status: 'A' | 'I' | 'R'; price: number | null };
const statusNames = { A: '사용', I: '중지', R: '수리 중' };

export function EquipmentGrid({ rows, onInspect }: {
  rows: Equipment[]; onInspect: (row: Equipment) => void;
}) {
  const columns: DataGridColumn<Equipment>[] = [
    { id: 'name', header: '장비', accessor: row => row.name, flex: 1 },
    { id: 'status', header: '상태', accessor: row => row.status, width: 140,
      cell: row => statusNames[row.status],
      // 정렬과 필터는 코드값을, CSV와 Excel은 이름을 사용합니다.
      exportAccessor: row => statusNames[row.status] },
    { id: 'price', header: '구입 금액', accessor: row => row.price, align: 'end' },
    { id: 'action', header: '작업', accessor: () => null, sortable: false,
      cell: row => <Button size="sm" onClick={() => onInspect(row)}>점검</Button>,
      // 버튼만 있는 열은 파일에 저장하지 않습니다.
      exportable: false },
  ];

  return <DataGrid label="장비 목록" rows={rows} columns={columns} getRowId={row => row.id}
    selectable exportable exportFormats={['csv', 'xlsx']} exportFileName="equipment.csv" />;
}`;
