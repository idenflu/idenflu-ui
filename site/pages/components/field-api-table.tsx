import { Table, TableContainer, TableHeader, TableBody, TableRow, TableHeaderCell, TableCell } from "@idenflu/idf-ui-react";
import { publicAPIDocs, publicAPIType, type APIContracts, type APIPropertyRow, type SourceDocumentedRow } from "../../public-api";

export type Row=readonly [name:string,type:string,initial:string,description:string];

type ReferenceTableProps = {label:string} & (
  {contracts:APIContracts;rows:readonly (APIPropertyRow|SourceDocumentedRow)[]} | {contracts?:undefined;rows:readonly Row[]}
);

export function ReferenceTable(props:ReferenceTableProps) {
  const {label}=props;
  const rows:readonly Row[]=props.contracts === undefined ? props.rows : props.rows.map(row=>{
    const [initial,description]=row.length === 1 ? publicAPIDocs(props.contracts!,row[0]) : [row[1],row[2]];
    return [row[0],publicAPIType(props.contracts!,row[0]),initial,description];
  });
  // 키보드 표에서는 같은 키 조합을 여러 대상에 사용할 수 있다.
  return <TableContainer label={label} className="site-convenience-api-table"><Table size="sm">
    <caption className="sr-only">{label}: 항목, 타입, 기본값과 사용 방법</caption>
    <TableHeader><TableRow><TableHeaderCell scope="col">항목</TableHeaderCell><TableHeaderCell scope="col">타입</TableHeaderCell><TableHeaderCell scope="col">기본값</TableHeaderCell><TableHeaderCell scope="col">설명</TableHeaderCell></TableRow></TableHeader>
    <TableBody>{rows.map(([name,type,initial,description])=><TableRow key={JSON.stringify([name,type])}><TableHeaderCell scope="row"><code>{name}</code></TableHeaderCell><TableCell><code>{type}</code></TableCell><TableCell><code>{initial}</code></TableCell><TableCell>{description}</TableCell></TableRow>)}</TableBody>
  </Table></TableContainer>;
}

const fieldLayoutProps:readonly APIPropertyRow[]=[
  ['requiredMark','LocaleProvider의 requiredMark, 없으면 field.required 문구','required인 필드의 라벨 옆에 표시할 내용입니다. 개별 필드, 가장 가까운 LocaleProvider의 requiredMark, 현재 언어의 field.required 순서로 적용합니다. false·null·빈 문자열은 표시와 여백을 없애고, 0은 그대로 표시하며, undefined는 다음 설정을 따릅니다. 장식으로만 읽히므로 필수 검증과 접근 가능한 이름은 바뀌지 않습니다.'],
  ['hideLabel','false','화면에서 라벨을 숨기고 접근 가능한 이름은 유지합니다. 숨긴 라벨에는 필수 표시를 그리지 않고, 왼쪽 라벨 배치는 위쪽 배치로 바꿔 라벨 열을 없앱니다.'],
  ['className','undefined','라벨·입력·문구를 감싼 바깥 요소에 클래스를 추가합니다. 모든 필드가 같은 요소에 적용합니다. 너비나 필드 토큰(--ids-field-*)은 이 클래스에 지정하세요.'],
];

/** Every field puts className on the same outer element and shares the classNames keys. */
export const fieldClassProps:readonly APIPropertyRow[]=[
  ...fieldLayoutProps,
  ['classNames','undefined','내부 요소에 기본 클래스 뒤로 클래스를 추가합니다. label은 라벨, input은 실제 입력(범위 선택은 두 입력 모두), helperText·error는 아래 문구입니다. 모든 필드가 같은 키를 사용합니다.'],
];

/** 날짜·시간 필드는 공통 키에 popup을 더합니다. */
export const pickerClassProps:readonly APIPropertyRow[]=[
  ...fieldLayoutProps,
  ['classNames','undefined','내부 요소에 기본 클래스 뒤로 클래스를 추가합니다. label은 라벨, input은 실제 입력(범위 선택은 두 입력 모두), popup은 열린 선택 팝업, helperText·error는 아래 문구입니다.'],
];

/** 필드 전체의 포커스 이벤트입니다. 안쪽 버튼과 팝업 사이의 이동은 알리지 않습니다. */
export const focusProps:readonly APIPropertyRow[]=[
  ['onFocus / onBlur','undefined','포커스가 컴포넌트에 들어오거나 버튼과 팝업까지 모두 벗어날 때 한 번 호출합니다. 안에서 이동할 때는 호출하지 않습니다. 폼 라이브러리에서 방문한 필드를 기록할 때 onBlur를 사용하세요.'],
];

export const labelPositionProps:readonly APIPropertyRow[]=[
  ['labelPosition',"'top'",'라벨을 입력 위(top) 또는 왼쪽(left)에 둡니다. 화면 너비가 600px 이하이거나 hideLabel을 지정하면 위쪽 배치를 사용합니다. 왼쪽 라벨의 너비는 --ids-field-label-width로 맞춥니다.'],
];

const fieldValueProps:readonly APIPropertyRow[]=[
  ['label','필수','입력 이름입니다. 문자열이나 React 노드를 전달합니다.'],
  ['id / name','자동 ID / undefined','id는 입력·라벨 연결에 사용합니다. data-* 속성도 같은 입력에 전달합니다. 범위 필드는 두 입력의 id에 -start와 -end를 붙이고 data-*는 시작 입력에 전달합니다. name을 지정해야 FormData에 포함됩니다. 범위 필드의 제출 이름은 아래 설명을 확인하세요.'],
  ['required / readOnly / disabled','false','required는 필수값을 검증하고 라벨에 필수 표시를 추가합니다. 읽기 전용 값은 제출되며 비활성 값은 FormData에서 제외됩니다.'],
  ['size','기본 크기(md)','높이·여백·아이콘 크기를 같은 토큰으로 관리합니다.'],
  ['helperText / error','undefined','도움말과 외부 오류입니다. 둘 다 React 노드를 받으며 내부 형식·범위 오류도 표시하고 외부 error가 우선합니다. undefined·null·false·빈 문자열은 오류가 없는 것으로 봅니다. 외부 error는 문구와 aria-invalid에만 반영하므로 폼 제출을 막지 않습니다. 브라우저의 폼 검증에는 필드의 형식·범위·필수 조건만 사용합니다.'],
  ['onValidityChange','undefined','입력한 글자를 값으로 확정할 수 있는지가 바뀌면 (valid, message)로 호출합니다. 잘못 입력한 동안에는 onValueChange가 호출되지 않아 앱에 이전 값이 남아 있으므로, valid가 false이면 저장을 막으세요. message는 이유를 설명하는 문구이고 유효하면 빈 문자열입니다. 처음부터 잘못된 값이나 비어 있는 필수 입력은 화면에 표시한 직후 호출합니다. 외부 error는 포함하지 않으며 비활성과 읽기 전용은 유효한 상태로 봅니다.'],
  ['ref','undefined','실제 input을 가리킵니다. 범위 선택의 표준 ref는 시작 입력입니다. ref.current?.focus()로 첫 오류나 원하는 필드로 이동합니다.'],
  ['aria-describedby / aria-invalid','undefined','외부 설명 ID와 내부 도움말·오류 ID를 함께 연결합니다. 외부 aria-invalid 또는 내부 오류가 있으면 오류 상태로 전달합니다. 오류 문구는 error나 별도 설명으로 제공하세요.'],
];

export const fieldProps:readonly APIPropertyRow[]=[...fieldValueProps, ...fieldClassProps];
export const pickerProps:readonly APIPropertyRow[]=[...fieldValueProps, ...pickerClassProps];
