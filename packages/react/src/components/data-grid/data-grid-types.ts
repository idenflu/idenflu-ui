import type * as React from 'react';
import type { FocusWithinProps } from '../../shared/forwarded-props';
import type { DataGridExportFormat } from './data-grid-file';
import type { DataGridColumnVirtualizationOptions } from './data-grid-column-window';
import type { DataGridServerOptions } from './data-grid-server';
import type { DataGridSlots } from './data-grid-slots';
import type { DataGridToolbarItem } from './data-grid-toolbar';
import type { DataGridVirtualizationOptions } from './data-grid-virtual';

/** select 편집기의 선택지입니다. */
export interface DataGridEditorOption {
  /** 저장할 값입니다. accessor 값을 문자열로 바꿔 비교합니다. 빈 문자열은 값을 비우는 항목입니다. */
  value: string;
  /** 목록과 편집기에 표시하는 이름입니다. */
  label: string;
  /**
   * 목록에서 고를 수 없게 합니다.
   * @defaultValue false
   */
  disabled?: boolean;
}
/** editor 함수에 전달하는 초안과 동작입니다. 저장, 취소 버튼과 오류 문구는 그리드가 표시합니다. */
export interface DataGridEditorProps {
  /** 입력의 접근 가능한 이름으로 사용할 열 제목입니다. */
  label: string;
  /** 아직 저장하지 않은 값입니다. */
  value: string;
  /** 초안을 바꿉니다. 표시하던 오류는 지웁니다. */
  onValueChange: (value: string) => void;
  /**
   * validate로 검사한 뒤 저장합니다. 고르는 즉시 저장하려면 고른 값을 전달합니다. 생략하면 현재 초안을
   * 저장합니다.
   */
  commit: (value?: string) => void;
  /** 초안을 버리고 편집을 끝냅니다. */
  cancel: () => void;
  /** 저장 결과를 기다리는 동안 true입니다. 포커스는 유지하고 값만 바꾸지 못하게 합니다. */
  readOnly: boolean;
  /** 입력 요소에 연결할 오류 상태와 설명입니다. */
  inputProps: {'aria-invalid'?: true; 'aria-describedby'?: string};
}
/** 숫자 열의 표시, 숫자 편집기와 범위 필터가 함께 사용하는 형식입니다. */
export interface DataGridNumberOptions {
  /**
   * 셀, 편집기와 범위 필터에 천 단위 쉼표를 표시합니다. 저장하고 필터링하는 값에는 쉼표가 없습니다.
   * @defaultValue false
   */
  grouping?: boolean;
  /**
   * 소수 자릿수의 상한입니다. 0~6 또는 제한하지 않는 'any'를 사용합니다. 셀에는 반올림해 표시하고, 편집기에
   * 더 긴 소수를 입력하면 반올림하지 않고 오류로 안내합니다. 필터 입력은 제한하지 않습니다.
   * @defaultValue 'any'
   */
  decimals?: number | 'any';
  /**
   * 숫자 앞에 표시하는 단위입니다. 저장하는 값에는 포함하지 않습니다.
   * @defaultValue undefined
   */
  prefix?: string;
  /**
   * 숫자 뒤에 표시하는 단위입니다. 저장하는 값에는 포함하지 않으며, 함께 붙여 넣은 단위는 제외하고 읽습니다.
   * @defaultValue undefined
   */
  suffix?: string;
  /**
   * 편집기에 입력할 수 있는 최솟값입니다. 긴 소수나 큰 수는 문자열로 지정합니다. valueParser로 바꾸기 전의
   * 입력값을 검사하며 필터 입력은 제한하지 않습니다.
   * @defaultValue undefined
   */
  min?: number | string;
  /**
   * 편집기에 입력할 수 있는 최댓값입니다. 적용 기준은 min과 같습니다.
   * @defaultValue undefined
   */
  max?: number | string;
  /**
   * 편집기의 증감 버튼과 편집기·필터의 방향키로 바꾸는 폭입니다. 직접 입력한 값이 이 폭에 맞는지는 검사하지
   * 않습니다. decimals 안에서 나타낼 수 있는 양수여야 합니다.
   * @defaultValue 1
   */
  step?: number | string;
}
/** 열 메뉴에 표시할 작업입니다. 정렬, 필터, 고정, 숨기기와 너비 순서로 표시합니다. */
export type DataGridColumnMenuItem = 'sort' | 'filter' | 'pin' | 'hide' | 'width';
/** 관련 열을 묶는 상위 머리글입니다. children에 그룹을 넣으면 여러 단으로 표시합니다. */
export interface DataGridColumnGroup {
  /** 그룹의 고유 ID입니다. 이름이 같은 그룹도 이 값으로 구분합니다. */
  id: string;
  /** 상위 제목입니다. 하위 열의 접근 가능한 이름, 카드의 항목 이름과 내보낸 파일의 제목 앞에도 붙입니다. */
  header: string;
  /**
   * 하위 열의 ID 또는 하위 그룹입니다. 표시 순서는 바꾸지 않으며 columns와 columnOrder를 따릅니다. 여러
   * 그룹에 넣은 열은 처음 찾은 그룹에만 포함합니다.
   */
  children: readonly (string | DataGridColumnGroup)[];
  /**
   * 상위 제목의 텍스트 정렬입니다.
   * @defaultValue 'center'
   */
  align?: 'start' | 'center' | 'end';
}
/** 집계 함수가 받는 값입니다. */
export interface DataGridAggregateContext<T> {
  /** 집계 범위에 포함된 데이터 행입니다. */
  rows: readonly T[];
  /** 이 열에서 숫자로 읽을 수 있는 accessor 값입니다. 0은 포함하고 빈 값과 숫자가 아닌 값은 제외합니다. */
  values: readonly number[];
  /** 집계하는 열의 ID입니다. */
  columnId: string;
}
/**
 * 열의 집계 방법입니다. sum과 average는 숫자로 읽을 수 있는 값만 계산하고, count는 빈 값도 포함한 행 수입니다.
 * 다른 계산은 표시할 내용을 반환하는 함수로 지정합니다.
 */
export type DataGridAggregate<T> = 'sum' | 'average' | 'count' | ((context: DataGridAggregateContext<T>) => React.ReactNode);
/** 표 아래에 열을 맞춰 표시하는 집계 행입니다. */
export interface DataGridSummaryRow<T> {
  /** 집계 행의 고유 ID입니다. */
  id: string;
  /**
   * 집계 행의 이름입니다. 집계 범위와 건수를 항상 함께 표시합니다.
   * @defaultValue LocaleProvider의 dataGrid.summary · '집계'
   */
  label?: React.ReactNode;
  /**
   * 집계할 행의 범위입니다. page는 현재 페이지, filtered는 검색과 필터를 통과한 모든 페이지, selected는 조회
   * 조건에 가려진 행도 포함한 선택 행입니다.
   * @defaultValue 'filtered'
   */
  scope?: 'page' | 'filtered' | 'selected';
  /**
   * 열 ID별 집계 방법입니다. server를 사용하고 범위에 현재 페이지 밖의 행이 있으면 계산하지 않고 대시를
   * 표시합니다. 이때는 values로 서버의 집계를 전달합니다.
   * @defaultValue {}
   */
  aggregates?: Readonly<Record<string, DataGridAggregate<T>>>;
  /**
   * 앱이나 서버에서 계산한 열 ID별 표시 값입니다. 같은 열의 aggregates보다 우선합니다.
   * @defaultValue {}
   */
  values?: Readonly<Record<string, React.ReactNode>>;
}
/** 행 그룹 하나입니다. */
export interface DataGridRowGroup<T> {
  /** collapsedGroupIds에 사용하는 ID입니다. keys를 JSON.stringify로 바꾼 값입니다. */
  id: string;
  /** 이 단계의 기준 열 ID입니다. */
  columnId: string;
  /** 첫 단계부터 이 그룹까지의 키입니다. */
  keys: readonly string[];
  /** 검색과 필터를 통과한 그룹의 모든 행입니다. server를 사용하면 받은 페이지의 행만 포함합니다. */
  rows: readonly T[];
}
/** 앱이나 서버에서 계산한 그룹 전체의 건수와 소계입니다. */
export interface DataGridRowGroupValues {
  /**
   * 그룹 전체의 행 수입니다. 생략하면 받은 행 수를 이 페이지의 건수로 표시합니다.
   * @defaultValue undefined
   */
  count?: number;
  /**
   * 열 ID별 소계입니다. 없는 열은 대시로 표시하며 aggregates로 대신 계산하지 않습니다.
   * @defaultValue {}
   */
  values?: Readonly<Record<string, React.ReactNode>>;
}
/** 행을 묶는 기준과 그룹별 소계입니다. */
export interface DataGridRowGrouping<T> {
  /** 그룹 기준으로 사용할 열 ID입니다. 두 개 이상이면 순서대로 안쪽 그룹을 만듭니다. 없는 열 ID는 무시합니다. */
  columnIds: readonly string[];
  /**
   * 같은 그룹인지 비교할 키입니다. 이름이 같은 다른 대상을 구분하려면 고유 ID를 반환합니다. 생략하면
   * accessor 값을 사용합니다.
   * @defaultValue undefined
   */
  getGroupKey?: (row: T, columnId: string) => string | number | null | undefined;
  /**
   * 그룹 제목입니다. 그룹의 첫 행을 전달합니다. 생략하면 열의 표시 형식을 적용한 accessor 값을 사용합니다.
   * @defaultValue undefined
   */
  getGroupLabel?: (row: T, columnId: string) => string;
  /**
   * 열 ID별 소계 방법입니다. 필터를 통과한 그룹 전체를 계산하며, server를 사용하면 받은 페이지의 행만
   * 계산하고 범위를 함께 표시합니다.
   * @defaultValue {}
   */
  aggregates?: Readonly<Record<string, DataGridAggregate<T>>>;
  /**
   * 앱이나 서버가 계산한 그룹 전체의 건수와 소계를 반환합니다. 값을 반환한 그룹에는 aggregates를 적용하지
   * 않습니다. undefined를 반환하면 aggregates로 계산합니다.
   * @defaultValue undefined
   */
  getGroupValues?: (group: DataGridRowGroup<T>) => DataGridRowGroupValues | undefined;
}
export interface DataGridColumn<T> {
  /** 열의 고유 ID입니다. 정렬, 필터, 숨김, 너비와 편집을 이 값으로 연결합니다. */
  id: string;
  /** 열 제목입니다. 필터와 편집 컨트롤의 이름, 내보낸 파일의 제목으로도 사용합니다. */
  header: string;
  /**
   * 검색, 필터, 정렬과 편집에 사용하는 원시 값입니다. 숫자로 정렬하려면 number를
   * 반환합니다. null, undefined, 빈 문자열, NaN은 방향과 관계없이 마지막에 정렬합니다. 정렬
   * 순서가 표시하는 값과 다르면 sortAccessor를 함께 지정합니다.
   */
  accessor: (row: T) => string | number | null | undefined;
  /**
   * accessor 값과 함께 전체 검색에 사용할 문자열입니다. 정렬, 열 필터, 내보내기에는
   * 사용하지 않습니다.
   * @defaultValue undefined
   */
  searchAccessor?: (row: T) => string | null | undefined;
  /**
   * 정렬할 때 accessor 대신 비교할 값입니다. 처리 단계나 우선순위처럼 표시하는 글자와 순서가 다른
   * 열에 사용합니다. 비교 방법과 빈 값을 마지막에 두는 규칙은 accessor와 같습니다.
   * @defaultValue undefined
   */
  sortAccessor?: (row: T) => string | number | null | undefined;
  /**
   * CSV와 Excel에만 저장할 값입니다. 코드값을 이름으로 내보낼 때 사용하며 화면, 정렬,
   * 필터와 편집은 바꾸지 않습니다. 생략하면 accessor 값을, null과 undefined를 반환하면 빈 셀을
   * 저장합니다.
   * @defaultValue undefined
   */
  exportAccessor?: (row: T) => string | number | null | undefined;
  /**
   * false이면 CSV와 Excel에서 제외합니다. 동작 버튼만 있는 열에 사용합니다.
   * @defaultValue true
   */
  exportable?: boolean;
  /**
   * 셀에 표시할 내용입니다. 화면만 바꾸며 정렬, 필터, 내보내기에는 영향을 주지 않습니다.
   * 생략하면 accessor 값을 표시하고 null과 undefined는 대시로 표시합니다.
   * @defaultValue undefined
   */
  cell?: (row: T) => React.ReactNode;
  /**
   * 숫자의 천 단위 구분, 소수 자릿수, 단위와 입력 범위입니다. 표와 카드의 셀, number 편집기와 number 필터에
   * 함께 적용합니다. 정렬, 검색, 내보내기는 원시 값을 그대로 사용합니다.
   * @defaultValue undefined
   */
  numberOptions?: DataGridNumberOptions;
  /**
   * 원시 값을 셀에 표시할 문자열로 바꿉니다. null, undefined와 빈 문자열에는 호출하지 않습니다. cell이 있으면
   * cell을 표시하고, 없으면 numberOptions의 표시 형식보다 우선합니다. valueParser도 지정하면 text, number와 직접
   * 만든 편집기는 이 문자열로 편집을 시작합니다.
   * @defaultValue undefined
   */
  valueFormatter?: (value: string | number, row: T) => string;
  /**
   * 행의 값에 따라 셀에 상태 색, 아이콘과 짧은 설명을 함께 표시합니다.
   * null이나 undefined를 반환하면 원래 표시를 유지합니다. 편집과 내보내기에는 적용하지 않습니다.
   * @defaultValue undefined
   */
  conditionalFormat?: (row: T) => {
    tone: 'success' | 'warning' | 'danger' | 'info';
    label: string;
  } | null | undefined;
  /**
   * false이면 정렬 버튼을 표시하지 않고 이 열을 가리키는 정렬 조건도 적용하지 않습니다.
   * @defaultValue true
   */
  sortable?: boolean;
  /**
   * 제목과 셀의 텍스트 정렬입니다. 금액과 수량에는 end를 사용합니다.
   * @defaultValue 'start'
   */
  align?: 'start' | 'center' | 'end';
  /**
   * 셀 내용을 한 줄로 표시하고 넘치는 부분을 말줄임합니다. 잘린 셀에 포인터를 올리거나 Tab으로
   * 이동하면 전체 내용을 표시합니다. cell을 함께 쓰면 글자나 인라인 요소를 반환합니다.
   * @defaultValue false
   */
  truncate?: boolean;
  /**
   * cardBreakpoint로 행을 카드로 표시할 때 이 열을 놓을 자리입니다. title은 카드 제목, aside는 제목
   * 오른쪽, field는 열 제목과 값, action은 카드 아래의 동작이고 hidden은 카드에서만 숨깁니다. title을
   * 지정한 열이 없으면 자리를 정하지 않은 첫 열이 제목이 됩니다.
   * @defaultValue 'field'
   */
  card?: 'title' | 'aside' | 'field' | 'action' | 'hidden';
  /**
   * 열 너비입니다. 숫자와 px, 표 너비를 기준으로 하는 %를 지원하며 auto나 calc() 같은
   * 다른 값은 160px로 처리합니다. minWidth와 maxWidth 안에서 적용합니다.
   * @defaultValue 160px
   */
  width?: number | string;
  /**
   * 다른 열을 배치하고 남은 너비를 나누는 비율입니다. 양수이면 width보다 우선합니다.
   * @defaultValue undefined
   */
  flex?: number;
  /**
   * 열의 최소 너비(px)입니다. 열이 모두 들어가지 않으면 표를 가로로 스크롤합니다.
   * @defaultValue 96
   */
  minWidth?: number;
  /**
   * 열의 최대 너비(px)입니다. minWidth보다 작으면 minWidth를 사용합니다.
   * @defaultValue 600
   */
  maxWidth?: number;
  /**
   * false이면 사용자가 너비를 조절하는 핸들을 숨깁니다.
   * @defaultValue true
   */
  resizable?: boolean;
  /**
   * 가로로 스크롤해도 열을 고정할 쪽입니다. start는 앞쪽, end는 끝쪽으로 옮겨 고정하며 RTL에서는 좌우가
   * 바뀝니다. 다른 열을 표시할 공간이 없거나 화면 너비가 600px 이하이면 양쪽 고정을 함께 해제합니다.
   * @defaultValue undefined
   */
  pinned?: 'start' | 'end';
  /**
   * 열 필터의 종류입니다. text는 부분 일치, number는 최소와 최대 범위, date는 시작일과
   * 종료일을 포함한 기간, select는 하나와 일치, multi-select는 여러 값 중 하나와 일치하는
   * 행을 표시합니다. text는 대소문자와 띄어쓰기를 구분하지 않습니다. date는 값에 적힌
   * 연월일만 비교하며 시간대를 바꾸지 않습니다.
   * @defaultValue undefined
   */
  filter?: 'text' | 'number' | 'date' | 'select' | 'multi-select';
  /**
   * select와 multi-select의 선택지입니다. value는 accessor 값을 문자열로 바꿔 비교합니다.
   * @defaultValue []
   */
  filterOptions?: readonly {value:string; label:string}[];
  /**
   * number 필터의 최소·최대 입력에 천 단위 쉼표를 표시합니다. 필터 값에는 쉼표가 없습니다. 지정하면
   * numberOptions.grouping보다 우선합니다.
   * @defaultValue numberOptions.grouping
   */
  filterGrouping?: boolean;
  /**
   * 셀에 편집 버튼을 표시합니다. 행마다 정하려면 함수를 전달합니다. DataGrid의 onCellEdit이나
   * onCellSave도 지정해야 편집할 수 있습니다.
   * @defaultValue false
   */
  editable?: boolean | ((row: T) => boolean);
  /**
   * 편집 입력의 종류입니다. select는 editorOptions에서 고르고 date는 YYYY-MM-DD 날짜를 입력하거나 달력에서
   * 고릅니다. 다른 입력은 초안과 동작을 받아 요소를 반환하는 함수로 추가합니다. 저장과 취소, 검사, 포커스는
   * 모두 같은 규칙을 따르며 종류와 관계없이 문자열을 전달합니다. 비운 값은 빈 문자열입니다.
   * @defaultValue 'text'
   */
  editor?: 'text' | 'number' | 'select' | 'date' | ((editor: DataGridEditorProps, row: T) => React.ReactNode);
  /**
   * select 편집기의 선택지입니다. 행마다 고를 수 있는 값이 다르면 함수를 전달합니다. 셀에는 accessor 값을
   * 표시하므로 이름을 표시하려면 cell도 지정합니다.
   * @defaultValue filterOptions
   */
  editorOptions?: readonly DataGridEditorOption[] | ((row: T) => readonly DataGridEditorOption[]);
  /**
   * 바뀐 입력을 저장할 문자열로 변환합니다. number 편집기에서는 쉼표와 단위를 뺀 숫자를 받습니다. 빈 값과 바꾸지
   * 않은 값에는 호출하지 않습니다. Error를 던지면 저장하지 않고 message를 셀에 오류로 표시합니다.
   * @defaultValue undefined
   */
  valueParser?: (value: string, row: T) => string;
  /**
   * 저장하기 전에 값을 검사합니다. valueParser가 있으면 변환한 값을 받습니다. 문자열을 반환하면 저장하지 않고 셀에
   * 오류로 표시합니다.
   * @defaultValue undefined
   */
  validate?: (value: string, row: T) => string | undefined;
  /**
   * 검사를 통과한 저장값을 반영한 새 행을 만듭니다. 결과는 onCellEdit과 onCellSave의 nextRow로 전달하며, 그리드는
   * rows를 바꾸지 않습니다. 받은 행과 중첩 객체를 직접 바꾸지 않고 복사해 반환합니다. 바꾸지 않은 값에는 호출하지
   * 않으며, 비운 값은 빈 문자열로 받습니다. Error를 던지면 저장하지 않고 message를 표시합니다.
   * @defaultValue undefined
   */
  valueSetter?: (row: T, value: string) => T;
  /**
   * 현재 페이지에서 이어지는 행의 셀을 세로로 합칩니다. true이면 accessor 값이 같은 행을 합치고 빈 값과 공백만
   * 있는 값은 합치지 않습니다. 함수에는 바로 앞의 행과 현재 행을 전달하며 true를 반환하면 합칩니다. 셀은 합친
   * 범위의 첫 행으로 표시합니다. 편집할 수 있는 셀과 카드에는 적용하지 않습니다.
   * @defaultValue false
   */
  rowSpan?: boolean | ((previous: T, row: T) => boolean);
  /**
   * 이 셀이 차지할 열 수입니다. 행마다 정하려면 함수를 전달합니다. columnIds는 이 열부터 같은 고정 영역의
   * 마지막 열까지 화면에 표시하는 순서의 ID입니다. 1 이상의 정수가 아니거나, 영역을 넘거나, 편집할 수 있는 다른
   * 셀을 가리면 합치지 않습니다. 카드에는 적용하지 않습니다.
   * @defaultValue 1
   */
  colSpan?: number | ((row: T, columnIds: readonly string[]) => number);
  /**
   * 이 열의 메뉴에 표시할 작업입니다. DataGrid의 columnMenu보다 우선합니다. false이면 메뉴를 숨깁니다.
   * @defaultValue DataGrid의 columnMenu
   */
  columnMenu?: boolean | readonly DataGridColumnMenuItem[];
}
/** 열 하나의 정렬 조건입니다. */
export interface DataGridSort {
  /** 정렬할 열의 ID입니다. */
  columnId: string;
  /** asc는 오름차순, desc는 내림차순입니다. */
  direction: 'asc' | 'desc';
}
/** 정렬 조건 목록입니다. 배열 순서가 우선순위입니다. */
export type DataGridSortModel = readonly DataGridSort[];
/**
 * 열 ID별 필터 값입니다. text와 select는 문자열, multi-select는 문자열 배열, number와 date는
 * min과 max를 사용합니다. date의 min과 max는 YYYY-MM-DD 날짜입니다. 빈 값은 조건을 적용하지
 * 않습니다.
 */
export type DataGridFilters = Record<string, string | string[] | {min?: string; max?: string}>;
/** 저장한 셀 편집 내용입니다. */
export interface DataGridCellEdit<T> {
  /** 편집하기 전의 행입니다. */
  row: T;
  /** getRowId가 반환한 행 ID입니다. */
  rowId: string;
  /** 편집한 열의 ID입니다. */
  columnId: string;
  /** 입력한 값입니다. 숫자 편집기에서도 문자열이고 날짜는 YYYY-MM-DD이며 비운 값은 빈 문자열입니다. valueParser가 있으면 변환한 값입니다. */
  value: string;
  /** 열의 valueSetter가 만든 변경 후보 행입니다. valueSetter가 없으면 생략합니다. */
  nextRow?: T;
}
/** 저장하지 못한 이유입니다. */
export interface DataGridCellSaveResult {
  /** 셀에 표시할 이유입니다. 비어 있으면 저장한 것으로 봅니다. */
  error?: string;
}
/** footer 함수에 전달하는 현재 조회와 선택 상태입니다. */
export interface DataGridFooterContext<T> {
  /**
   * rows의 전체 건수입니다. 검색과 필터를 적용하지 않습니다. server를 사용하면 조건을 적용한 서버의 전체
   * 건수입니다.
   */
  totalCount: number;
  /** 검색과 필터를 적용한 건수입니다. 불러오는 중이거나 오류이면 0입니다. */
  filteredCount: number;
  /** 유효한 선택 건수입니다. 검색 결과 밖의 선택도 포함합니다. server를 사용하면 다른 페이지의 선택도 포함합니다. */
  selectedCount: number;
  /**
   * 검색, 필터, 정렬을 적용한 모든 페이지의 행입니다. 불러오는 중이거나 오류이면 비어 있습니다. server를
   * 사용하면 현재 페이지의 행만 포함합니다.
   */
  filteredRows: readonly T[];
  /** 현재 페이지의 모든 행입니다. 가상 스크롤로 아직 표시하지 않은 행도 포함합니다. */
  pageRows: readonly T[];
  /**
   * 선택한 행을 rows의 순서로 전달합니다. 검색 결과 밖의 행도 포함합니다. server를 사용하면 현재 페이지에서
   * 선택한 행만 포함합니다.
   */
  selectedRows: readonly T[];
  /** 1부터 시작하는 현재 페이지입니다. 페이지 이동을 끄면 1입니다. */
  page: number;
  /** 전체 페이지 수입니다. 페이지 이동을 끄면 1입니다. */
  pageCount: number;
  /** 페이지당 행 수입니다. 페이지 이동을 꺼도 설정한 값을 유지합니다. */
  pageSize: number;
  /** 페이지 이동을 사용하는지 나타냅니다. */
  pagination: boolean;
  /** 불러오는 중인지 나타냅니다. 합계 대신 안내를 표시할 때 사용합니다. */
  loading: boolean;
  /** 오류 안내를 지정했는지 나타냅니다. */
  hasError: boolean;
}
export interface DataGridClassNames {
  /** 제목과 도구를 포함한 상단 영역입니다. */
  toolbar?: string;
  /** 툴바의 도구 묶음입니다. */
  tools?: string;
  /** 검색 입력을 감싼 필드입니다. */
  search?: string;
  /** 선택한 행의 작업 영역입니다. 선택이 없으면 같은 자리를 차지하는 빈 영역에 적용합니다. */
  selection?: string;
  /** toolbarActions로 전달한 작업을 감싼 영역입니다. */
  toolbarActions?: string;
  /** 스크롤 영역과 스크롤바를 함께 감싸는 영역입니다. 남은 높이를 배분할 때 사용합니다. */
  viewport?: string;
  /** 표 또는 카드 목록을 스크롤하는 영역입니다. */
  scroll?: string;
  /** 카드 모드가 아닐 때의 표입니다. */
  table?: string;
  /** 행 선택 열과 고정 열을 포함한 각 열의 머리글 셀입니다. */
  headerCell?: string;
  /** 각 데이터 행 또는 카드입니다. */
  row?: string;
  /** 행 선택 열과 고정 열을 포함한 본문의 각 데이터 셀입니다. */
  cell?: string;
  /** 직접 지정한 내용도 포함하는 하단 영역입니다. */
  footer?: string;
}

/** 그리드 밖에서 적용한 조회 조건입니다. */
export interface DataGridExternalConditions {
  /**
   * 지금 표시하는 결과에 그리드 밖의 조건을 적용했는지 나타냅니다. 입력 중인 값이 아니라 마지막으로 조회한
   * 조건을 기준으로 합니다. 조건과 관계없이 등록된 자료가 없다면 false를 전달합니다.
   */
  active: boolean;
  /**
   * 결과 없음 안내의 조건 초기화를 누르면 한 번 호출합니다. 앱의 조건을 지우고 다시 조회합니다. 그리드의
   * 검색과 열 필터도 있으면 먼저 지웁니다.
   */
  onReset: () => void;
}

/** storageKey로 자동 저장할 수 있는 DataGrid 설정입니다. rowGrouping은 columnIds만 저장합니다. */
export type DataGridPersistKey = 'columnWidths' | 'columnOrder' | 'hiddenColumnIds' | 'pinnedColumns' | 'density' | 'pageSize' | 'sortModel' | 'rowGrouping';
export interface DataGridProps<T> extends FocusWithinProps {
  /**
   * 바깥 요소의 ID입니다. data-* 속성도 같은 요소에 전달합니다.
   * @defaultValue undefined
   */
  id?: string;
  /** 툴바에 표시할 제목입니다. 그리드, 표와 페이지 이동의 접근 가능한 이름으로도 사용합니다. */
  label: string;
  /**
   * 툴바에서 제목을 숨깁니다. 건수와 그리드, 표, 페이지 이동의 접근 가능한 이름은 유지합니다.
   * @defaultValue false
   */
  hideLabel?: boolean;
  /**
   * 전체 데이터입니다. 검색, 필터, 정렬, 페이지 이동은 이 배열에서 처리하며 원본은 바꾸지
   * 않습니다. 서버에서 한 페이지씩 받으면 server를 함께 지정하고 현재 페이지의 행만 전달합니다.
   */
  rows: readonly T[];
  /**
   * 서버가 조회한 페이지를 표시합니다. 지정하면 rows를 다시 검색, 필터, 정렬하거나 나누지 않고, query,
   * filters, sort, sortModel, page, pageSize와 각각의 default, change 속성 대신 server.request를 사용합니다.
   * 선택과 내보내기는 전달받은 행을 기준으로 하므로 showSelectAllResults는 적용하지 않고 현재 페이지만
   * 내보냅니다.
   * @defaultValue undefined
   */
  server?: DataGridServerOptions;
  /** 열의 값, 표시, 정렬, 필터, 너비와 편집 방법입니다. */
  columns: readonly DataGridColumn<T>[];
  /**
   * 행의 고유 ID를 반환합니다. 선택, 편집, 스크롤 위치를 이 값으로 유지하므로 배열 순서
   * 대신 데이터의 ID를 사용합니다.
   */
  getRowId: (row: T) => string;
  /**
   * 행 선택과 셀 편집 버튼을 스크린 리더에 읽어 줄 이름입니다. 생략하면 getRowId가 반환한
   * 값을 사용합니다.
   * @defaultValue undefined
   */
  getRowLabel?: (row: T) => string;
  /**
   * 행을 선택하는 체크박스와 선택 도구를 표시합니다. Shift를 누른 채 선택하면 직전에 바꾼
   * 행부터 그 행까지 한 번에 바꿉니다.
   * @defaultValue false
   */
  selectable?: boolean;
  /**
   * 행의 빈 영역이나 텍스트를 클릭해도 선택합니다. 버튼, 링크, 입력은 제외합니다. false이면
   * 체크박스로만 선택합니다.
   * @defaultValue true
   */
  selectOnRowClick?: boolean;
  /**
   * false를 반환한 행은 선택할 수 없고 전체 선택과 선택 건수에서도 제외합니다.
   * @defaultValue undefined
   */
  isRowSelectable?: (row: T) => boolean;
  /**
   * 앱에서 제어하는 선택한 행 ID입니다. rows에 없거나 선택할 수 없는 ID는 무시합니다. server를 사용하면
   * 다른 페이지의 ID도 유지합니다. 그사이 삭제되거나 권한이 바뀐 행은 그리드가 알 수 없으므로 선택한 행을
   * 처리할 때 서버에서 다시 확인합니다.
   * @defaultValue undefined
   */
  selectedRowIds?: readonly string[];
  /**
   * 처음 선택할 행 ID입니다. selectedRowIds가 있으면 사용하지 않습니다.
   * @defaultValue []
   */
  defaultSelectedRowIds?: readonly string[];
  /**
   * 사용자가 선택을 바꿀 때 유효한 선택 ID 전체를 전달합니다.
   * @defaultValue undefined
   */
  onSelectedRowIdsChange?: (ids: string[]) => void;
  /**
   * 현재 페이지를 모두 선택하면 검색과 필터 결과 전체를 선택하는 버튼을 표시합니다. 페이지
   * 이동을 사용할 때만 적용합니다.
   * @defaultValue false
   */
  showSelectAllResults?: boolean;
  /**
   * 행을 선택했을 때 툴바에 추가할 버튼입니다. 선택한 ID는 selectedRowIds로 연결합니다.
   * @defaultValue undefined
   */
  selectionActions?: React.ReactNode;
  /**
   * 툴바에 항상 표시할 버튼입니다. 불러오는 중이거나 오류일 때 직접 비활성화해야 합니다.
   * @defaultValue undefined
   */
  toolbarActions?: React.ReactNode;
  /**
   * 툴바와 열 필터의 크기입니다. 본문 행과 하단의 크기는 바꾸지 않습니다.
   * @defaultValue 'sm'
   */
  toolbarSize?: 'sm' | 'md' | 'lg';
  /**
   * 툴바 도구의 순서입니다. 지정하지 않은 도구는 기본 순서대로 뒤에 붙으며 Tab 순서도 함께
   * 바뀝니다. 기본 순서는 search, selection, columnFilters, density, columns, export,
   * resetFilters, actions입니다.
   * @defaultValue 기본 순서
   */
  toolbarOrder?: readonly DataGridToolbarItem[];
  /**
   * 전체 검색 입력을 표시합니다. false이면 query도 적용하지 않습니다.
   * @defaultValue true
   */
  searchable?: boolean;
  /**
   * 검색 입력의 접근 가능한 이름입니다.
   * @defaultValue LocaleProvider의 dataGrid.search · '검색'
   */
  searchLabel?: string;
  /**
   * 앱에서 제어하는 검색어입니다. 모든 열의 값에서 대소문자와 띄어쓰기를 구분하지 않고
   * 찾습니다.
   * @defaultValue undefined
   */
  query?: string;
  /**
   * 처음 검색어입니다. query가 있으면 사용하지 않습니다.
   * @defaultValue ''
   */
  defaultQuery?: string;
  /**
   * 검색어를 입력하거나 지울 때 호출합니다.
   * @defaultValue undefined
   */
  onQueryChange?: (query: string) => void;
  /**
   * 앱에서 제어하는 열 필터 값입니다. 열에 filter를 지정해야 적용합니다.
   * @defaultValue undefined
   */
  filters?: DataGridFilters;
  /**
   * 처음 열 필터 값입니다. filters가 있으면 사용하지 않습니다.
   * @defaultValue {}
   */
  defaultFilters?: DataGridFilters;
  /**
   * 열 필터를 바꾸거나 초기화할 때 필터 값 전체를 전달합니다.
   * @defaultValue undefined
   */
  onFiltersChange?: (filters: DataGridFilters) => void;
  /**
   * 앱에서 제어하는 정렬 조건 하나입니다. null은 정렬하지 않은 상태입니다. 여러 열로 정렬하려면
   * sortModel을 사용하며, sortModel이 있으면 이 값은 사용하지 않습니다.
   * @defaultValue undefined
   */
  sort?: DataGridSort | null;
  /**
   * 처음 정렬 조건입니다. defaultSortModel이 있으면 사용하지 않습니다.
   * @defaultValue null
   */
  defaultSort?: DataGridSort | null;
  /**
   * 첫 번째 정렬 조건이 바뀔 때 호출합니다. 여러 열의 정렬은 onSortModelChange로 받습니다.
   * @defaultValue undefined
   */
  onSortChange?: (sort: DataGridSort | null) => void;
  /**
   * 앱에서 제어하는 정렬 조건 목록입니다. 앞의 조건부터 적용하며 sort보다 우선합니다.
   * @defaultValue undefined
   */
  sortModel?: DataGridSortModel;
  /**
   * 처음 정렬 조건 목록입니다. 생략하면 defaultSort를 사용합니다.
   * @defaultValue undefined
   */
  defaultSortModel?: DataGridSortModel;
  /**
   * 사용자가 정렬을 바꿀 때 정렬 조건 전체를 전달합니다.
   * @defaultValue undefined
   */
  onSortModelChange?: (sortModel: DataGridSort[]) => void;
  /**
   * 앱에서 제어하는 1부터 시작하는 페이지입니다. rows 전체를 pageSize로 나눈 위치이며 서버
   * 페이지 번호는 server.request로 전달합니다. 범위를 벗어나면 onPageChange로 보정할 페이지를 알립니다. 불러오는 중이거나 오류일 때는 보정하지 않습니다.
   * @defaultValue undefined
   */
  page?: number;
  /**
   * 처음 페이지입니다. page가 있으면 사용하지 않습니다.
   * @defaultValue 1
   */
  defaultPage?: number;
  /**
   * 페이지를 이동하거나, 조회 조건이 바뀌어 첫 페이지로 돌아가거나, 범위를 벗어난 페이지를
   * 보정할 때 호출합니다.
   * @defaultValue undefined
   */
  onPageChange?: (page: number) => void;
  /**
   * 앱에서 제어하는 페이지당 행 수입니다.
   * @defaultValue undefined
   */
  pageSize?: number;
  /**
   * 처음 페이지당 행 수입니다. pageSize가 있으면 사용하지 않습니다.
   * @defaultValue 10
   */
  defaultPageSize?: number;
  /**
   * 사용자가 페이지당 행 수를 바꿀 때 호출합니다.
   * @defaultValue undefined
   */
  onPageSizeChange?: (pageSize: number) => void;
  /**
   * 페이지당 행 수의 선택지입니다. 현재 행 수는 목록에 없어도 함께 표시합니다.
   * @defaultValue [5, 10, 20, 50]
   */
  pageSizeOptions?: readonly number[];
  /**
   * 앱에서 제어하는 행 간격입니다. onDensityChange가 없으면 간격을 바꾸는 버튼을 숨깁니다.
   * @defaultValue undefined
   */
  density?: 'default' | 'compact';
  /**
   * 처음 행 간격입니다. density가 있으면 사용하지 않습니다.
   * @defaultValue 'default'
   */
  defaultDensity?: 'default' | 'compact';
  /**
   * 사용자가 행 간격을 바꿀 때 호출합니다.
   * @defaultValue undefined
   */
  onDensityChange?: (density: 'default' | 'compact') => void;
  /**
   * 행 간격을 바꾸는 버튼을 표시합니다.
   * @defaultValue true
   */
  showDensityToggle?: boolean;
  /**
   * 본문에서 서로 이웃한 열 사이에 세로 구분선을 표시합니다. 고정 열의 경계와 열 너비 조절선은
   * 이 값과 관계없이 표시합니다.
   * @defaultValue false
   */
  showColumnDividers?: boolean;
  /**
   * 툴바부터 하단까지 그리드의 왼쪽과 오른쪽 가장자리에 외곽선을 표시합니다. 값을 바꿔도 열
   * 너비는 같습니다.
   * @defaultValue false
   */
  showSideBorders?: boolean;
  /**
   * 열 필터를 켜고 끄는 버튼을 표시합니다. 처음에는 꺼져 있고, 끄면 필터를 모두 지웁니다.
   * false이면 필터 행을 항상 표시합니다.
   * @defaultValue false
   */
  showColumnFilterToggle?: boolean;
  /**
   * 열이 둘 이상일 때 표시할 열을 고르는 메뉴를 제공합니다.
   * @defaultValue true
   */
  showColumnVisibility?: boolean;
  /**
   * 앱에서 제어하는 숨긴 열 ID입니다. 지금 없는 열 ID는 무시하며, 모든 열을 숨기도록 지정해도
   * 첫 열은 표시합니다.
   * @defaultValue undefined
   */
  hiddenColumnIds?: readonly string[];
  /**
   * 처음 숨길 열 ID입니다. ‘기본 열 복원’도 첫 렌더링의 이 값으로 되돌립니다. hiddenColumnIds가
   * 있으면 복원 기준으로만 사용합니다.
   * @defaultValue []
   */
  defaultHiddenColumnIds?: readonly string[];
  /**
   * 사용자가 열을 숨기거나 표시할 때 숨긴 열 ID 전체를 전달합니다.
   * @defaultValue undefined
   */
  onHiddenColumnIdsChange?: (ids: string[]) => void;
  /**
   * 앱에서 제어하는 열 ID의 순서입니다. 숨긴 열도 포함하며, 고정한 열은 각 고정 영역 안에서 이 순서를
   * 따릅니다. 지금 없는 열 ID는 무시하고, 목록에 없는 새 열은 columns에서 바로 앞에 있는 열 뒤에 놓습니다. 빈
   * 배열이면 columns의 순서입니다.
   * @defaultValue undefined
   */
  columnOrder?: readonly string[];
  /**
   * 처음 열 순서입니다. ‘기본 열 복원’도 첫 렌더링의 이 값으로 되돌립니다. columnOrder가 있으면 복원
   * 기준으로만 사용합니다.
   * @defaultValue []
   */
  defaultColumnOrder?: readonly string[];
  /**
   * 사용자가 열을 옮기거나 기본 순서로 되돌릴 때 전체 열 ID의 순서를 한 번 전달합니다. 숨긴 열과 지금
   * 없는 열의 ID도 제자리에 유지합니다. 기본 순서로 되돌리면 defaultColumnOrder를 전달합니다.
   * @defaultValue undefined
   */
  onColumnOrderChange?: (order: string[]) => void;
  /**
   * 열 머리글을 끌거나 이동 버튼에서 Space와 방향키로 순서를 바꿉니다. 고정한 열은 같은 쪽에 고정한 열
   * 사이에서만 옮깁니다. 표시 열 메뉴의 ‘기본 열 복원’은 숨긴 열과 함께 순서도 되돌립니다. 카드에서는
   * 옮길 수 없고 정한 순서만 적용합니다.
   * @defaultValue false
   */
  reorderable?: boolean;
  /**
   * 관련 열을 상위 머리글로 묶어 여러 단으로 표시합니다. 이어져 있는 같은 그룹의 열만 묶고 고정 영역의
   * 경계에서 나눕니다. 정렬, 필터, 이동과 너비 조절은 하위 열에서 사용합니다.
   * @defaultValue []
   */
  columnGroups?: readonly DataGridColumnGroup[];
  /**
   * 각 열 머리글에 정렬, 필터, 고정, 숨기기와 너비를 바꾸는 메뉴를 표시합니다. 배열이면 지정한 작업만
   * 표시합니다. 열의 설정에 따라 사용할 수 없는 작업은 제외하고, 열 숨기기는 showColumnVisibility가 false이면
   * 표시하지 않습니다. 카드에는 표시하지 않습니다.
   * @defaultValue false
   */
  columnMenu?: boolean | readonly DataGridColumnMenuItem[];
  /**
   * 앱에서 제어하는 열 ID별 고정 위치입니다. 지정하면 열의 pinned 대신 사용하며 목록에 없는 열은 고정하지
   * 않습니다.
   * @defaultValue undefined
   */
  pinnedColumns?: Readonly<Record<string, 'start' | 'end'>>;
  /**
   * 사용자가 열 메뉴에서 고정을 바꾸거나 기본 열을 복원할 때 고정한 열 전체를 전달합니다. pinnedColumns 없이
   * 지정하면 그리드는 고정을 바꾸지 않으므로 앱에서 columns의 pinned에 반영합니다. 둘 다 생략하면 그리드가
   * 고정 상태를 관리합니다.
   * @defaultValue undefined
   */
  onPinnedColumnsChange?: (pinnedColumns: Record<string, 'start' | 'end'>) => void;
  /**
   * 앱에서 제어하는 열 ID별 너비(px)입니다. 열의 width와 flex보다 우선하며 minWidth와 maxWidth
   * 안에서 적용합니다. 지금 없는 열 ID는 무시합니다.
   * @defaultValue undefined
   */
  columnWidths?: Readonly<Record<string, number>>;
  /**
   * 저장한 너비로 시작할 때 사용하는 처음 열 너비(px)입니다. columnWidths가 있으면 사용하지
   * 않습니다.
   * @defaultValue undefined
   */
  defaultColumnWidths?: Readonly<Record<string, number>>;
  /**
   * 사용자가 너비 조절을 마치거나 원래 너비로 되돌릴 때 한 번 호출합니다. 끄는 동안에는
   * 호출하지 않습니다. 같은 배치로 복원할 수 있도록 앞쪽 flex, % 열의 너비도 전달합니다.
   * @defaultValue undefined
   */
  onColumnWidthsChange?: (widths: Record<string, number>) => void;
  /**
   * 열 배치, 밀도, 페이지당 행 수, 정렬과 그룹 기준을 브라우저 localStorage에 자동 저장할 키입니다. 사용자,
   * 화면과 표를 구분하는 값을 지정합니다. 같은 키로 다시 열면 마지막 설정을 복원하고, 키가 바뀌면 표를 새로
   * 시작합니다. 복원만으로는 변경 콜백을 호출하지 않습니다. 앱에서 제어하는 속성은 앱의 값을 우선하고
   * 저장만 하며, server를 사용하면 정렬과 페이지당 행 수는 저장하지 않습니다. 생략하거나 빈 문자열이면
   * 저장소를 사용하지 않습니다. 저장값은 clearDataGridStorage로 지웁니다.
   * @defaultValue undefined
   */
  storageKey?: string;
  /**
   * storageKey로 저장하고 복원할 설정입니다. rowGrouping은 묶는 열과 순서만 저장하며, 속성을 생략했을 때
   * 복원합니다. 그룹을 해제한 상태를 저장하려면 columnIds에 빈 배열을 전달하세요.
   * @defaultValue 8개 설정 모두
   */
  persist?: readonly DataGridPersistKey[];
  /**
   * 데이터 행 대신 불러오는 중이라는 안내를 표시합니다. 현재 페이지는 유지합니다.
   * @defaultValue false
   */
  loading?: boolean;
  /**
   * 데이터 행 대신 표시할 오류 안내입니다. null과 false는 오류가 없는 상태이고, loading이 true이면
   * 불러오는 중 안내를 먼저 표시합니다.
   * @defaultValue undefined
   */
  error?: React.ReactNode;
  /**
   * 오류 안내에 다시 시도 버튼을 표시하고, 버튼을 누르면 호출합니다. 조회를 시작해 버튼이 사라지면
   * 포커스를 표로 옮기고, 다시 실패하면 새 버튼으로 옮깁니다. 그사이 사용자가 옮긴 포커스는 유지합니다.
   * @defaultValue undefined
   */
  onRetry?: () => void;
  /**
   * FilterBar처럼 그리드 밖에서 적용한 조회 조건입니다. rows가 비었을 때 등록된 자료가 없는 상태와 조건에 맞는
   * 결과가 없는 상태를 구분하고, 조건 초기화에 앱의 조건도 포함합니다.
   * @defaultValue undefined
   */
  externalConditions?: DataGridExternalConditions;
  /**
   * rows가 비었을 때의 안내입니다. 검색이나 필터 결과가 없을 때는 별도의 안내를 표시합니다.
   * @defaultValue LocaleProvider의 dataGrid.empty · '등록된 데이터가 없습니다.'
   */
  emptyMessage?: React.ReactNode;
  /**
   * 툴바와 하단을 제외한 표의 최대 높이입니다. 숫자는 px이며, 넘치는 행은 제목을 고정한 채
   * 표 안에서 스크롤합니다. 가상 스크롤에서 fillHeight 없이 생략하면 480px을 사용합니다.
   * @defaultValue undefined
   */
  maxHeight?: number | string;
  /**
   * 높이가 정해진 세로 flex 컨테이너의 남은 높이를 채웁니다. 가상 스크롤에서는 일반
   * 블록 부모의 높이도 넘지 않으며, 그 높이가 정해지지 않으면 표를 480px로 제한합니다.
   * @defaultValue false
   */
  fillHeight?: boolean;
  /**
   * 그리드 너비가 이 값(px)보다 좁으면 표 대신 행마다 카드 하나로 표시합니다. 정렬과 전체 선택은 카드
   * 위로, 열 필터는 필터 버튼으로 옮깁니다. 생략하면 너비와 관계없이 표로 표시합니다. 서버 렌더링과
   * 너비를 재기 전에는 표로 표시합니다.
   * @defaultValue undefined
   */
  cardBreakpoint?: number;
  /**
   * 값이 바뀌면 가로와 세로 스크롤을 처음으로 돌립니다. 그리드 밖의 조건으로 rows를 다시
   * 조회할 때 사용합니다. 그리드 안에서 바꾼 조건과 페이지에는 필요하지 않습니다.
   * @defaultValue undefined
   */
  scrollResetKey?: string | number;
  /**
   * 바깥 요소에 추가할 클래스입니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 툴바, 표, 데이터 행과 하단 영역에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  classNames?: DataGridClassNames;
  /**
   * 검색 결과 전체와 선택한 행을 파일로 내보내는 버튼을 표시합니다. 저장할 열은
   * exportColumns로 정합니다.
   * @defaultValue false
   */
  exportable?: boolean;
  /**
   * 저장할 때 제안할 파일 이름입니다. 확장자는 형식에 맞게 바꾸고, 선택한 행은 이름 뒤에
   * -selected를 붙입니다.
   * @defaultValue 'data-grid.csv'
   */
  exportFileName?: string;
  /**
   * 제공할 파일 형식입니다. exportable이 true일 때 형식마다 버튼을 표시합니다. 그리드 너비가
   * 600px 이하이고 형식이 둘 이상이면 버튼 하나를 누르고 메뉴에서 형식을 고릅니다.
   * @defaultValue ['csv']
   */
  exportFormats?: readonly DataGridExportFormat[];
  /**
   * 파일에 저장할 열입니다. visible은 보이는 열만, all은 숨긴 열까지 저장합니다. 열 순서는
   * 화면과 같고, 열의 exportable이 false이면 두 값 모두 제외합니다.
   * @defaultValue 'visible'
   */
  exportColumns?: 'visible' | 'all';
  /**
   * 입력에서 Tab 또는 Shift+Tab으로 저장 후 같은 페이지의 다음 또는 이전 셀을 편집합니다.
   * 이동할 셀이 없으면 기본 포커스 순서를 따릅니다.
   * @defaultValue false
   */
  editOnTab?: boolean;
  /**
   * 셀 편집을 저장할 때 호출합니다. 그리드는 rows를 바꾸지 않으므로 앱에서 값을 반영합니다. 바꾸지 않고
   * 저장해도 호출하지만, valueParser나 valueSetter가 있는 열은 값이 바뀌었을 때만 호출합니다.
   * onCellEdit과 onCellSave를 모두 생략하면 셀을 편집할 수 없습니다.
   * @defaultValue undefined
   */
  onCellEdit?: (change: DataGridCellEdit<T>) => void;
  /**
   * 셀 편집을 서버에 저장하고 결과를 Promise로 알립니다. onCellEdit 대신 사용하며 둘 다 지정하면 이 함수만
   * 호출합니다. 완료하기 전에 앱의 rows에 확정된 값을 반영합니다. 기다리는 동안 같은 셀을 다시 저장하지 않고,
   * error를 반환하거나 Promise가 실패하면 초안과 이유를 남겨 다시 저장할 수 있게 합니다. 바꾸지 않은
   * 값으로는 호출하지 않습니다.
   * @defaultValue undefined
   */
  onCellSave?: (change: DataGridCellEdit<T>) => Promise<DataGridCellSaveResult | void>;
  /**
   * 화면 근처의 행만 렌더링합니다. 행이 많을 때 사용하며, 검색과 정렬은 rows 전체에 적용합니다.
   * @defaultValue false
   */
  virtualized?: boolean | DataGridVirtualizationOptions;
  /**
   * 가로 화면 근처의 열만 렌더링합니다. 열이 수십 개 이상일 때 사용합니다. 고정한 열, 편집 중인 열과 포커스가
   * 있는 열은 화면 밖에서도 유지합니다. 검색, 정렬과 내보내기에는 모든 열을 사용하고 카드에는 적용하지
   * 않습니다. virtualized와 따로 지정하며 함께 사용할 수 있습니다.
   * @defaultValue false
   */
  virtualizedColumns?: boolean | DataGridColumnVirtualizationOptions;
  /**
   * 열을 기준으로 행을 묶고 그룹별 건수와 소계를 표시합니다. 검색, 필터와 정렬을 적용한 뒤 묶고, 페이지는
   * 데이터 행 수로 나눕니다. 그룹 제목은 선택, 편집, 내보내기와 페이지 건수에 포함하지 않습니다. 렌더링마다 새
   * 객체를 만들지 않습니다.
   * @defaultValue undefined
   */
  rowGrouping?: DataGridRowGrouping<T>;
  /**
   * 앱에서 제어하는 접은 그룹의 ID입니다. 지금 없는 그룹의 ID는 무시합니다.
   * @defaultValue undefined
   */
  collapsedGroupIds?: readonly string[];
  /**
   * 처음 접어 둘 그룹의 ID입니다. collapsedGroupIds가 있으면 사용하지 않습니다.
   * @defaultValue []
   */
  defaultCollapsedGroupIds?: readonly string[];
  /**
   * 사용자가 그룹을 접거나 펼칠 때 접은 그룹의 ID 전체를 전달합니다.
   * @defaultValue undefined
   */
  onCollapsedGroupIdsChange?: (ids: string[]) => void;
  /**
   * 표 아래에 열을 맞춰 표시하는 집계 행입니다. 정렬, 선택, 편집, 내보내기와 페이지 건수에 포함하지 않으며
   * footer와 함께 사용할 수 있습니다. 불러오는 중이거나 오류이거나 결과가 없으면 표시하지 않습니다.
   * @defaultValue []
   */
  summaryRows?: readonly DataGridSummaryRow<T>[];
  /**
   * 집계 행을 표의 스크롤 영역 아래에 고정합니다. 카드에서는 목록 끝에 표시합니다.
   * @defaultValue false
   */
  stickySummary?: boolean;
  /**
   * 결과를 페이지로 나눕니다. false이면 결과 전체를 한 번에 표시합니다. 생략하면 일반 표와 server를 사용하는
   * 표에서는 나누고 가상 스크롤에서는 나누지 않습니다.
   * @defaultValue !virtualized || !!server
   */
  pagination?: boolean;
  /**
   * 툴바, 빈 화면과 페이지 이동을 각각 컴포넌트로 교체합니다. 생략은 기본 표시, null은 숨김입니다.
   * footer를 지정하면 slots.pagination은 사용하지 않습니다.
   * @defaultValue undefined
   */
  slots?: DataGridSlots;
  /**
   * 건수와 페이지 이동을 포함한 하단 전체를 바꿉니다. null이나 false는 하단을 숨깁니다. 합계를
   * 표시하려면 현재 상태를 받는 함수를 전달합니다.
   * @defaultValue undefined
   */
  footer?: React.ReactNode | ((context: DataGridFooterContext<T>) => React.ReactNode);
}
