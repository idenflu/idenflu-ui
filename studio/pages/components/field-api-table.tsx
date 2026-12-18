import { Table, TableContainer, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from "@idenflu/idf-ui-react";
import { publicAPIType, type APIContracts, type APIPropertyRow } from "../../public-api";

export type Row=readonly [name:string,type:string,initial:string,description:string];

type ReferenceTableProps = {label:string} & (
  {contracts:APIContracts;rows:readonly APIPropertyRow[]} | {contracts?:undefined;rows:readonly Row[]}
);

export function ReferenceTable(props:ReferenceTableProps) {
  const {label}=props;
  const rows:readonly Row[]=props.contracts === undefined ? props.rows : props.rows.map(([name,initial,description])=>[name,publicAPIType(props.contracts!,name),initial,description]);
  return <TableContainer label={label} className="studio-convenience-api-table"><Table density="sm">
    <caption className="sr-only">{label}: 항목, 타입, 기본값과 사용 방법</caption>
    <TableHeader><TableRow><TableHeaderCell scope="col">항목</TableHeaderCell><TableHeaderCell scope="col">타입</TableHeaderCell><TableHeaderCell scope="col">기본값</TableHeaderCell><TableHeaderCell scope="col">설명</TableHeaderCell></TableRow></TableHeader>
    <TableBody>{rows.map(([name,type,initial,description])=><TableRow key={name}><TableHeaderCell scope="row"><code>{name}</code></TableHeaderCell><TableCell><code>{type}</code></TableCell><TableCell><code>{initial}</code></TableCell><TableCell>{description}</TableCell></TableRow>)}</TableBody>
  </Table></TableContainer>;
}

export const fieldProps:readonly APIPropertyRow[]=[
  ['label','필수','입력 이름입니다. 문자열이나 React 노드를 전달합니다.'],
  ['id / name','자동 ID / undefined','id는 입력·라벨 연결에 사용합니다. name을 지정해야 FormData에 포함됩니다. 범위 필드의 제출 이름은 아래 설명을 확인하세요.'],
  ['required / readOnly / disabled','false','required는 필수값을 검증하고 라벨에 필수 표시를 추가합니다. 읽기 전용 값은 제출되며 비활성 값은 FormData에서 제외됩니다.'],
  ['size','기본 크기(md)','높이·여백·아이콘 크기를 같은 토큰으로 관리합니다.'],
  ['helperText / error','undefined','도움말과 외부 오류입니다. 내부 형식·범위 오류도 표시하며 외부 error가 우선합니다.'],
  ['ref','undefined','실제 input을 가리킵니다. 범위 선택의 표준 ref는 시작 입력입니다. ref.current?.focus()로 첫 오류나 원하는 필드로 이동합니다.'],
  ['aria-describedby / aria-invalid','undefined','외부 설명 ID와 내부 도움말·오류 ID를 함께 연결합니다. 외부 aria-invalid 또는 내부 오류가 있으면 오류 상태로 전달합니다. 오류 문구는 error나 별도 설명으로 제공하세요.'],
  ['className','undefined','최상위 래퍼에 클래스를 추가합니다. 내부 선택자는 이 클래스 아래에서 지정하세요.'],
];
