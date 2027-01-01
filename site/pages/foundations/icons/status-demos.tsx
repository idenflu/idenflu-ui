import * as React from 'react';
import { DataGrid, Segmented, Table, TableContainer, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell, type ChipVariant, type DataGridColumn } from '@idenflu/idf-ui-react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import {Section} from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';
import {StatusChip,statusDefinitions,type DemoStatus} from '../../../status-definitions';

const statuses=Object.keys(statusDefinitions) as DemoStatus[];
const rows=statuses.map(status=>({id:status,status,label:statusDefinitions[status].label,description:statusDefinitions[status].description}));

export function StatusIconDemos() {
  const [size,setSize]=React.useState('16');
  return <Section id="status-icon-guide" title="상태 아이콘과 사용 기준" description="상태는 아이콘과 문구로 함께 전달합니다. 강조한 칩에서도 동일한 도형을 사용합니다.">
    <Segmented label="상태 아이콘 크기" value={size} onValueChange={setSize} options={[14,16,18,20].map(value=>({value:String(value),label:`${value}px`}))} />
    <TableContainer label="상태 아이콘 사용 기준" className="site-status-table"><Table size="sm">
      <caption className="sr-only">상태별 기본·강조 아이콘과 칩, 사용 기준</caption>
      <TableHeader><TableRow><TableHeaderCell scope="col">상태</TableHeaderCell><TableHeaderCell scope="col">기본</TableHeaderCell><TableHeaderCell scope="col">강조</TableHeaderCell><TableHeaderCell scope="col">칩</TableHeaderCell><TableHeaderCell scope="col">사용 기준</TableHeaderCell></TableRow></TableHeader>
      <TableBody>{statuses.map(status=>{const item=statusDefinitions[status];return <TableRow key={status} data-status={status}>
        <TableHeaderCell scope="row">{item.label}</TableHeaderCell>
        <TableCell><div className="site-status-icon-sample">{React.cloneElement(item.icon,{size:Number(size)})}<code>{item.solidIcon}</code></div></TableCell>
        <TableCell><div className="site-status-icon-sample">{React.cloneElement(item.icon,{size:Number(size)})}<code>기본형 유지</code></div></TableCell>
        <TableCell><StatusChip status={status} size="sm" /></TableCell><TableCell>{item.description}</TableCell>
      </TableRow>;})}</TableBody>
    </Table></TableContainer>
    <p className="site-caption">진행 상태의 점은 정지형입니다. 처리 중인 요청에는 Spinner를 사용하고, 취소·차단·오류는 상태 문구와 사유를 함께 표시하세요.</p>
  </Section>;
}

const variants: ChipVariant[] = ['soft', 'outline', 'tintedOutline', 'fill'];
const variantOptions = variants.map(value => ({ value, label: value }));

const statusGridCode = (variant: ChipVariant) => `const columns: DataGridColumn<StatusRow>[] = [
  { id: "status", header: "상태", accessor: (row) => row.label, width: 130, filter: "select",
    filterOptions: rows.map((row) => ({ value: row.label, label: row.label })),
    cell: (row) => (
      <Chip color={row.color} variant="${variant}">
        {row.icon}
        {row.label}
      </Chip>
    ) },
  { id: "description", header: "사용 기준", accessor: (row) => row.description, flex: 1, minWidth: 300 },
];

<DataGrid
  label="상태 기준 데이터그리드"
  rows={rows}
  columns={columns}
  getRowId={(row) => row.id}
  getRowLabel={(row) => row.label}
  searchable={false}
  pagination={false}
  defaultDensity="compact"
  showColumnVisibility={false}
/>`;

export function DataGridStatusDemos() {
  const [variant,setVariant]=React.useState<ChipVariant>('soft');
  const columns:DataGridColumn<typeof rows[number]>[]=[
    {id:'status',header:'상태',accessor:row=>row.label,width:130,minWidth:120,filter:'select',filterOptions:rows.map(row=>({value:row.label,label:row.label})),cell:row=><StatusChip status={row.status} variant={variant} />},
    {id:'description',header:'사용 기준',accessor:row=>row.description,flex:1,minWidth:300,maxWidth:1600},
  ];
  return <Section id="data-grid-status-demo" title="상태 표시" description="상태 칩·토스트와 같은 상태 도형을 셀에서 사용합니다. accessor는 문자열을 반환해 검색·정렬·내보내기의 원시 값을 유지합니다.">
    <ExampleFrame language="tsx" label="상태 표시 데이터그리드 코드" code={statusGridCode(variant)}>
      <Segmented
        label="그리드 상태 칩 외형"
        value={variant}
        options={variantOptions}
        onValueChange={value => setVariant(variants.find(item => item === value) ?? 'soft')}
      />
      <DeferredExample height={440}>
        <DataGrid label="상태 기준 데이터그리드" rows={rows} columns={columns} getRowId={row=>row.id} getRowLabel={row=>row.label} searchable={false} pagination={false} defaultDensity="compact" showColumnVisibility={false} maxHeight={440} />
      </DeferredExample>
    </ExampleFrame>
  </Section>;
}
