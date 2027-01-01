import { Box, DataGrid, type DataGridColumn, type DataGridProps } from '@idenflu/idf-ui-react';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { DeferredExample } from '../../../components/DeferredExample';

type Project = {id:string; name:string; owner:string; progress:number; budget:number};
const rows:Project[] = [
  {id:'line-1',name:'디자인 시스템 v2',owner:'김민수',progress:72,budget:1250000},
  {id:'line-2',name:'모바일 앱 온보딩',owner:'이서연',progress:90,budget:860000},
  {id:'line-3',name:'파트너 포털',owner:'박지훈',progress:48,budget:0},
];
const columns:DataGridColumn<Project>[] = [
  {id:'name',header:'프로젝트',accessor:row=>row.name,flex:2,minWidth:150},
  {id:'owner',header:'담당자',accessor:row=>row.owner,flex:1,minWidth:96},
  {id:'progress',header:'진행률',accessor:row=>row.progress,flex:1,minWidth:96,align:'end',cell:row=>`${row.progress}%`},
  {id:'budget',header:'예산',accessor:row=>row.budget,flex:1,minWidth:130,align:'end',cell:row=>`${row.budget.toLocaleString('ko-KR')}원`},
];

type Lines = Pick<DataGridProps<Project>,'showColumnDividers'|'showSideBorders'>;
const combinations:readonly {title:string; use:string; lines:Lines}[] = [
  {title:'기본',use:'일반 조회 목록',lines:{}},
  {title:'열 구분선만',use:'카드 안에서 숫자 대조',lines:{showColumnDividers:true}},
  {title:'좌우 외곽선만',use:'양옆을 닫은 독립 표',lines:{showSideBorders:true}},
  {title:'두 옵션 모두',use:'셀 단위 정산과 편집',lines:{showColumnDividers:true,showSideBorders:true}},
];

export function DataGridLinesDemo() {
  return <Section id="data-grid-lines" numbered={false} title="열 구분선과 좌우 외곽선" description="showColumnDividers는 본문의 이웃한 열 사이에, showSideBorders는 툴바부터 하단까지 그리드의 양옆에 세로선을 표시합니다. 두 속성의 기본값은 false이며 따로 켤 수 있습니다.">
    <ExampleFrame
      language="tsx"
      label="데이터그리드 열 구분선과 좌우 외곽선 코드"
      code={`// 기본: 세로선 없이 위아래 경계와 행 구분선만 표시합니다.
<DataGrid label="프로젝트 예산" rows={rows} columns={columns} getRowId={(row) => row.id} />

// 열 구분선만: 카드 안에서 숫자를 대조합니다.
<DataGrid label="프로젝트 예산" rows={rows} columns={columns} getRowId={(row) => row.id}
  showColumnDividers />

// 좌우 외곽선만: 양옆을 닫던 이전 모양을 유지합니다.
<DataGrid label="프로젝트 예산" rows={rows} columns={columns} getRowId={(row) => row.id}
  showSideBorders />

// 두 옵션 모두: 셀 단위로 정산하거나 편집합니다.
<DataGrid label="프로젝트 예산" rows={rows} columns={columns} getRowId={(row) => row.id}
  showColumnDividers showSideBorders />`}
    >
      <Box display="grid" gap="var(--ids-space-06)" gridTemplateColumns="repeat(auto-fit, minmax(min(100%, 440px), 1fr))">
        {combinations.map(({title,use,lines})=><Box key={title} minWidth={0}>
          <p className="site-caption"><strong>{title}</strong> · {use}</p>
          <Box mt="var(--ids-space-02)">
            <DeferredExample height={220}>
              <DataGrid label={`프로젝트 예산 · ${title}`} rows={rows} columns={columns} getRowId={row=>row.id}
                searchable={false} pagination={false} defaultDensity="compact" {...lines} />
            </DeferredExample>
          </Box>
        </Box>)}
      </Box>
    </ExampleFrame>
    <ul>
      <li>어느 조합에서도 위아래 경계, 행 구분선, 고정 열의 경계와 헤더의 열 너비 조절선은 남습니다. 행 높이와 열 너비는 바뀌지 않습니다.</li>
      <li>좌우 외곽선을 항상 표시하던 이전 모양을 유지하려면 showSideBorders만 지정합니다.</li>
      <li>열을 숨기거나 고정하면 표시 중인 이웃한 열 사이에만 구분선을 그립니다. 선택 체크박스 열과 다음 열 사이에도 표시합니다.</li>
    </ul>
  </Section>;
}
