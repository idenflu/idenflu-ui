import * as React from 'react';
import { cva } from 'class-variance-authority';
import { ControlSizeContext } from '../../shared/control-size';
import { Button } from '../button/Button';
import { Chip } from '../chip/Chip';
import { IconButton } from '../icon-button/IconButton';
import { Checkbox } from '../selection';
import { ArrowDownIcon, ArrowUpIcon, ColumnsIcon, DownloadIcon, EditIcon, ExcelIcon, FilterIcon, GridIcon, RowsComfortableIcon, RowsCompactIcon, SearchIcon, XIcon } from '../../icons';
import { Pagination } from '../pagination/Pagination';
import { DecorativeRing } from '../spinner/SpinnerRing';
import { Table, TableContainer, TableHeader, TableRow, TableHeaderCell, TableCell } from '../table/Table';
import { TextField } from '../text-field/TextField';
import { Popover } from '../popover/Popover';
import { Tooltip } from '../tooltip/Tooltip';
import { MultiSelect, Select } from '../select/Select';
import { DateRangePicker } from '../date-picker/DatePicker';
import { dateKey, parseDate } from '../date-picker/date-utils';
import { DataGridCellEditor, downloadDataGridCsv } from './DataGridTools';
import { DataGridTruncatedCell } from './DataGridTruncatedCell';
import { downloadDataGridXlsx } from './data-grid-xlsx-download';
import { DataGridEditorNoticeContext } from './data-grid-editor-notice';
import { dataGridFileName, isDataGridColumnExported, type DataGridExportFormat } from './data-grid-file';
import { DataGridBody, defaultVirtualHeight, virtualRowEstimate, type DataGridVirtualizationOptions } from './data-grid-virtual';
import { TableScrollbars } from '../table/TableScrollbars';
import { useLocale } from '../locale/LocaleProvider';
import type { DataGridMessages } from '../locale/messages';
import { createDataGridResizes, getDataGridColumnWidthBounds as widthBounds, getDataGridResizeOverrides, getDataGridSavedWidths, isFluidDataGridColumn, resizeDataGridColumn, resolveDataGridColumnWidths, type DataGridColumnResizes } from './data-grid-sizing';
import type { DataGridSlots } from './data-grid-slots';
import { resolveDataGridToolbarOrder, type DataGridToolbarItem } from './data-grid-toolbar';
import { dataAttributes, focusWithin, type FocusWithinProps } from '../../shared/forwarded-props';
import { searchKey } from '../../shared/search-key';
import { useFocusAfterReset } from '../../shared/use-focus-after-reset';
export type { DataGridVirtualizationOptions } from './data-grid-virtual';
export type { DataGridSlots, DataGridToolbarProps, DataGridEmptyStateProps, DataGridPaginationProps } from './data-grid-slots';
export type { DataGridToolbarItem } from './data-grid-toolbar';
export type { DataGridExportFormat } from './data-grid-file';

const useClientLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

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
   * 열을 앞으로 옮기고 가로로 스크롤해도 고정합니다. 다른 열을 표시할 공간이 없거나
   * 화면 너비가 600px 이하이면 고정을 해제합니다.
   * @defaultValue undefined
   */
  pinned?: 'start';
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
   * 셀에 편집 버튼을 표시합니다. 행마다 정하려면 함수를 전달합니다. DataGrid의 onCellEdit도
   * 지정해야 편집할 수 있습니다.
   * @defaultValue false
   */
  editable?: boolean | ((row: T) => boolean);
  /**
   * 편집 입력의 종류입니다. number여도 onCellEdit에는 문자열을 전달합니다.
   * @defaultValue 'text'
   */
  editor?: 'text' | 'number';
  /**
   * 저장하기 전에 값을 검사합니다. 문자열을 반환하면 저장하지 않고 셀에 오류로 표시합니다.
   * @defaultValue undefined
   */
  validate?: (value: string, row: T) => string | undefined;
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
  /** 입력한 값입니다. 숫자 편집기에서도 문자열입니다. */
  value: string;
}
/** footer 함수에 전달하는 현재 조회와 선택 상태입니다. */
export interface DataGridFooterContext<T> {
  /** rows의 전체 건수입니다. 검색과 필터를 적용하지 않습니다. */
  totalCount: number;
  /** 검색과 필터를 적용한 건수입니다. 불러오는 중이거나 오류이면 0입니다. */
  filteredCount: number;
  /** 유효한 선택 건수입니다. 검색 결과 밖의 선택도 포함합니다. */
  selectedCount: number;
  /** 검색, 필터, 정렬을 적용한 모든 페이지의 행입니다. 불러오는 중이거나 오류이면 비어 있습니다. */
  filteredRows: readonly T[];
  /** 현재 페이지의 모든 행입니다. 가상 스크롤로 아직 표시하지 않은 행도 포함합니다. */
  pageRows: readonly T[];
  /** 선택한 행을 rows의 순서로 전달합니다. 검색 결과 밖의 행도 포함합니다. */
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

export interface DataGridProps<T> extends FocusWithinProps {
  /**
   * 바깥 요소의 ID입니다. data-* 속성도 같은 요소에 전달합니다.
   * @defaultValue undefined
   */
  id?: string;
  /** 툴바에 표시할 제목입니다. 그리드, 표와 페이지 이동의 접근 가능한 이름으로도 사용합니다. */
  label: string;
  /**
   * 전체 데이터입니다. 검색, 필터, 정렬, 페이지 이동은 이 배열에서 처리하며 원본은 바꾸지
   * 않습니다. 서버에서 받은 한 페이지만 넘기면 그 행만 전체 결과로 보고 1페이지로 표시합니다.
   */
  rows: readonly T[];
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
   * 앱에서 제어하는 선택한 행 ID입니다. rows에 없거나 선택할 수 없는 ID는 무시합니다.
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
   * 페이지 번호가 아닙니다. 범위를 벗어나면 onPageChange로 보정할 페이지를 알립니다. 불러오는 중이거나 오류일 때는 보정하지 않습니다.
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
   * 오류 안내에 다시 시도 버튼을 표시하고, 버튼을 누르면 호출합니다.
   * @defaultValue undefined
   */
  onRetry?: () => void;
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
   * 제공할 파일 형식입니다. exportable이 true일 때 형식마다 버튼을 표시합니다.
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
   * 셀 편집을 저장할 때 호출합니다. 그리드는 rows를 바꾸지 않으므로 앱에서 값을 반영합니다.
   * 지정하지 않으면 셀을 편집할 수 없습니다.
   * @defaultValue undefined
   */
  onCellEdit?: (change: DataGridCellEdit<T>) => void;
  /**
   * 화면 근처의 행만 렌더링합니다. 행이 많을 때 사용하며, 검색과 정렬은 rows 전체에 적용합니다.
   * @defaultValue false
   */
  virtualized?: boolean | DataGridVirtualizationOptions;
  /**
   * 결과를 페이지로 나눕니다. false이면 결과 전체를 한 번에 표시합니다. 생략하면 일반 표에서는
   * 나누고 가상 스크롤에서는 나누지 않습니다.
   * @defaultValue !virtualized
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

function useGridValue<T>(controlled: T | undefined, initial: T, onChange?: (value: T) => void) {
  const [internal, setInternal] = React.useState(initial);
  const value = controlled === undefined ? internal : controlled;
  const set = (next: T) => {
    if (Object.is(next, value)) return;
    if (controlled === undefined) setInternal(next);
    onChange?.(next);
  };
  return [value, set] as const;
}
const gridClasses = cva('idsDataGrid-root', {
  variants: {
    density: { default: 'idsDataGrid-default', compact: 'idsDataGrid-compact' },
    fillHeight: { true: 'idsDataGrid-fillHeight' },
    showSideBorders: { true: 'idsDataGrid-sideBorders' },
  },
});
const collator = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' });
/** Pinned columns come first; the others keep the order they were given in. */
const pinnedFirst = <T,>(columns: DataGridColumn<T>[]) => columns.sort((a, b) => Number(b.pinned === 'start') - Number(a.pinned === 'start'));
/** Where each column goes on a card. Without a title column, the first one left to the grid leads. */
function cardSlots<T>(columns: readonly DataGridColumn<T>[]) {
  const title = columns.some(column => column.card === 'title') ? undefined : columns.find(column => column.card === undefined);
  const inSlot = (slot: DataGridColumn<T>['card']) => columns.filter(column => (column === title ? 'title' : column.card ?? 'field') === slot);
  return {title:inSlot('title'), aside:inSlot('aside'), field:inSlot('field'), action:inSlot('action')};
}
/** The checkbox that selects every row: in the table header, or above the cards. */
const selectAllControl = ':is(thead, .idsDataGrid-cardBar) input[type="checkbox"]:not(:disabled)';
const positiveInteger = (value: number, fallback: number) => Number.isFinite(value) && value >= 1 ? Math.floor(value) : fallback;
/** Missing, empty and incalculable values have no order, so they always sort last. */
const isBlank = (value: string | number | null | undefined) => value == null || value === '' || Number.isNaN(value);
/** A control inside a row that handles its own press instead of selecting the row. */
const isRowControl = (target: Element) => !!target.closest('button,a[href],input,select,textarea,label,summary,[role="button"],[role="link"],[role="checkbox"],[role="combobox"],[role="switch"],[role="slider"],[role="spinbutton"],[contenteditable]:not([contenteditable="false"]),[data-grid-ignore-row-click]');
const hasFilter = (value: DataGridFilters[string]) => typeof value === 'string' ? !!value.trim() : Array.isArray(value) ? value.length > 0 : !!value && !!(value.min?.trim() || value.max?.trim());
/**
 * The calendar day written at the start of a value, or '' without one. A time or zone after
 * it is ignored rather than converted, so every time zone finds the same rows.
 */
const writtenDay = (value: string | number | null | undefined) => {
  const day = /^(\d{4}[-./]\d{1,2}[-./]\d{1,2}|\d{8})(?=$|[T\s])/.exec(String(value ?? '').trim());
  const date = day && parseDate(day[1]);
  return date ? dateKey(date) : '';
};
/** Mirrors the row filter: only criteria that narrow the result are summarized. */
function appliedFilterText<T>(column: DataGridColumn<T>, value: DataGridFilters[string] | undefined, text: Required<DataGridMessages>) {
  if (!column.filter || !value || !hasFilter(value)) return '';
  const label = (option: string) => column.filterOptions?.find(item => item.value === option)?.label ?? option;
  if (column.filter === 'multi-select') return Array.isArray(value) ? value.map(label).join(', ') : '';
  if (typeof value === 'string') return column.filter === 'select' ? label(value) : value.trim();
  if (Array.isArray(value)) return '';
  if (column.filter === 'date') {
    const from = writtenDay(value.min), to = writtenDay(value.max);
    return from && to ? `${from}–${to}` : from ? text.dateFrom(from) : to && text.dateTo(to);
  }
  if (column.filter !== 'number') return '';
  const min = value.min?.trim(), max = value.max?.trim();
  return min && max ? `${min}–${max}` : min ? text.atLeast(min) : text.atMost(max ?? '');
}

/**
 * 전달한 rows를 브라우저에서 검색, 필터, 정렬하고 페이지로 나누는 데이터 표입니다. 선택은 행 ID로
 * 유지하므로 페이지나 조건을 바꿔도 남습니다. ref는 바깥 요소를 가리킵니다.
 */
// forwardRef drops type parameters, so the cast keeps DataGrid generic over its row type.
export const DataGrid = React.forwardRef(function DataGrid<T>({
  id: rootId, label, rows, columns, getRowId, getRowLabel,
  selectable = false, selectOnRowClick = true, isRowSelectable, selectedRowIds, defaultSelectedRowIds = [], onSelectedRowIdsChange, showSelectAllResults = false, selectionActions, toolbarActions,
  toolbarSize = 'sm', toolbarOrder,
  searchable = true, searchLabel: searchLabelProp, query: controlledQuery, defaultQuery = '', onQueryChange,
  filters: controlledFilters, defaultFilters = {}, onFiltersChange,
  sort: controlledSort, defaultSort = null, onSortChange,
  sortModel: controlledSortModel, defaultSortModel, onSortModelChange,
  page: controlledPage, defaultPage = 1, onPageChange,
  pageSize: controlledPageSize, defaultPageSize = 10, onPageSizeChange, pageSizeOptions = [5, 10, 20, 50],
  density: controlledDensity, defaultDensity = 'default', onDensityChange, showDensityToggle = true, showColumnDividers = false, showSideBorders = false, showColumnFilterToggle = false, showColumnVisibility = true,
  hiddenColumnIds, defaultHiddenColumnIds = [], onHiddenColumnIdsChange, columnWidths, defaultColumnWidths, onColumnWidthsChange,
  loading = false, error, onRetry, emptyMessage: emptyMessageProp, maxHeight, fillHeight = false, cardBreakpoint, scrollResetKey, className, classNames,
  exportable = false, exportFileName = 'data-grid.csv', exportFormats = ['csv'], exportColumns = 'visible', onCellEdit,
  virtualized = false, pagination, slots: overrides, footer, onFocus, onBlur, ...rest
}: DataGridProps<T>, ref: React.ForwardedRef<HTMLDivElement>) {
  const text = useLocale().messages.dataGrid;
  const searchLabel = searchLabelProp ?? text.search;
  const { toolbar: Toolbar, emptyState: EmptyState, pagination: PageNavigation } = overrides ?? {};
  const emptyMessage = emptyMessageProp ?? text.empty;
  const id = React.useId();
  const [density, setDensity] = useGridValue(controlledDensity, defaultDensity, onDensityChange);
  const [query, setQuery] = useGridValue(controlledQuery, defaultQuery, onQueryChange);
  const [internalSortModel, setInternalSortModel] = React.useState<DataGridSortModel>(() => defaultSortModel ?? (defaultSort ? [defaultSort] : []));
  const requestedSortModel = React.useMemo(() => controlledSortModel ?? (controlledSort !== undefined ? controlledSort ? [controlledSort] : [] : internalSortModel), [controlledSortModel, controlledSort, internalSortModel]);
  const sorting = React.useMemo(() => {
    const seen = new Set<string>();
    return requestedSortModel.filter(item => {
      if (seen.has(item.columnId) || !['asc','desc'].includes(item.direction) || !columns.some(column => column.id === item.columnId && column.sortable !== false)) return false;
      seen.add(item.columnId);
      return true;
    });
  }, [requestedSortModel, columns]);
  const sort = sorting[0] ?? null;
  const [filters, setFilters] = useGridValue<DataGridFilters>(controlledFilters, defaultFilters, onFiltersChange);
  const [columnFiltersEnabled, setColumnFiltersEnabled] = React.useState(false);
  const filtersEnabled = !showColumnFilterToggle || columnFiltersEnabled;
  const appliedFilters = React.useMemo(()=>filtersEnabled ? filters : {},[filtersEnabled,filters]);
  const [requestedPage, setPage] = useGridValue(controlledPage, defaultPage, onPageChange);
  const [requestedPageSize, setPageSize] = useGridValue(controlledPageSize, defaultPageSize, onPageSizeChange);
  const [selected, setSelected] = useGridValue<readonly string[]>(selectedRowIds, defaultSelectedRowIds, values => onSelectedRowIdsChange?.([...values]));
  // Restoring the default columns returns to the hidden IDs given on the first render.
  const [initialHidden] = React.useState<readonly string[]>(() => [...defaultHiddenColumnIds]);
  const [hidden, setHidden] = useGridValue(hiddenColumnIds, initialHidden, ids => onHiddenColumnIdsChange?.([...ids]));
  const [internalResizes, setInternalResizes] = React.useState(() => createDataGridResizes(defaultColumnWidths));
  const committedResizes = React.useMemo(() => columnWidths ? createDataGridResizes(columnWidths) : internalResizes, [columnWidths, internalResizes]);
  // Widths while a separator is dragged. The app only hears about the result.
  const [draggedResizes, setDraggedResizes] = React.useState<DataGridColumnResizes | null>(null);
  const resizes = draggedResizes ?? committedResizes;
  const [narrow, setNarrow] = React.useState(false);
  const [editing, setEditing] = React.useState<{rowId:string; columnId:string; cards:boolean} | null>(null);
  // Turning a phone while a cell is edited would remount the editor and lose the draft.
  const cards = editing ? editing.cards : narrow;
  const [cardFiltersOpen, setCardFiltersOpen] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);
  const [exportError, setExportError] = React.useState('');
  const [focusedRowId, setFocusedRowId] = React.useState<string | null>(null);
  const root = React.useRef<HTMLDivElement>(null), scroll = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  const focusEvents = focusWithin({ onFocus, onBlur });
  // A reset hides the button that was pressed. Continue where the next criterion is
  // entered: the search field, else the first column filter, else the table itself.
  const focusAfterReset = useFocusAfterReset(() => root.current?.querySelector<HTMLElement>('.idsDataGrid-search input')
    ?? root.current?.querySelector<HTMLElement>(':is(.idsDataGrid-filterRow, .idsDataGrid-cardFilters) :is(input, button):not(:disabled)')
    ?? scroll.current ?? root.current);
  const header = React.useRef<HTMLTableSectionElement>(null);
  const prepareScroll = React.useRef<((offset:number) => void) | null>(null);
  const [viewportWidth, setViewportWidth] = React.useState<number>();
  const restoreEditor = React.useRef<string | null>(null);
  const editorInput = React.useRef<HTMLInputElement>(null), editorStart = React.useRef('');
  // The last move that an unsaved draft refused. Each refusal returns focus to the editor and
  // its count remounts multi-select filters, whose lists stay open after a choice.
  const [refusal, setRefusal] = React.useState<{editing: typeof editing; typing: boolean; count: number} | null>(null);
  const drag = React.useRef<{
    id:string; startX:number; startWidth:number; direction:number;
    resizes:DataGridColumnResizes; next:DataGridColumnResizes; leadingWidths:Array<readonly [string, number]>;
  } | null>(null);
  const virtualEnabled = virtualized !== false;
  const virtualMaxHeight = typeof maxHeight === 'number'
    ? Number.isFinite(maxHeight) && maxHeight > 0 ? maxHeight : defaultVirtualHeight
    : typeof maxHeight === 'string' && maxHeight.trim() && !/^(none|initial|inherit|unset|revert|revert-layer)$/i.test(maxHeight.trim()) ? maxHeight : defaultVirtualHeight;
  const viewportMaxHeight = virtualEnabled && (!fillHeight || maxHeight !== undefined) ? virtualMaxHeight : maxHeight;
  const virtualOptions = typeof virtualized === 'object' ? virtualized : undefined;
  const paginated = pagination ?? !virtualEnabled;
  const size = positiveInteger(requestedPageSize, 10);
  const needle = searchable ? searchKey(query) : '';
  const criteria = JSON.stringify([needle, sorting, appliedFilters, size]);
  const previousCriteria = React.useRef(criteria);
  const eventResetCriteria = React.useRef<string | null>(null);
  const criteriaChanged = previousCriteria.current !== criteria;
  const filtered = React.useMemo(() => {
    const multiFilters = new Map<string, Set<string>>();
    for (const column of columns) {
      const values = appliedFilters[column.id];
      if (column.filter === 'multi-select' && Array.isArray(values) && values.length) multiFilters.set(column.id, new Set(values));
    }
    const matching = rows.filter(row => {
      if (needle && !columns.some(column => searchKey(String(column.accessor(row) ?? '')).includes(needle)
        || searchKey(column.searchAccessor?.(row) ?? '').includes(needle))) return false;
      return columns.every(column => {
        const filter = appliedFilters[column.id];
        if (!column.filter || !filter || !hasFilter(filter)) return true;
        const value = column.accessor(row);
        if (column.filter === 'multi-select') return multiFilters.get(column.id)?.has(String(value ?? '')) ?? true;
        if (column.filter === 'number' && typeof filter === 'object' && !Array.isArray(filter)) {
          if (value == null || String(value).trim() === '') return false;
          const number = Number(value), min = filter.min?.trim(), max = filter.max?.trim();
          return Number.isFinite(number) && (!min || !Number.isFinite(Number(min)) || number >= Number(min)) && (!max || !Number.isFinite(Number(max)) || number <= Number(max));
        }
        if (column.filter === 'date' && typeof filter === 'object' && !Array.isArray(filter)) {
          const day = writtenDay(value), from = writtenDay(filter.min), to = writtenDay(filter.max);
          return (!from && !to) || (!!day && (!from || day >= from) && (!to || day <= to));
        }
        if (typeof filter !== 'string') return true;
        return column.filter === 'select' ? String(value ?? '') === filter : searchKey(String(value ?? '')).includes(searchKey(filter));
      });
    });
    const sortColumns = sorting.map(({columnId, direction}) => {
      const column = columns.find(item => item.id === columnId)!;
      return {direction, value:column.sortAccessor ?? column.accessor};
    });
    if (!sortColumns.length) return matching;
    return matching.map((row, index) => ({row, index})).sort((a, b) => {
      for (const {value, direction} of sortColumns) {
        const left = value(a.row), right = value(b.row);
        const leftBlank = isBlank(left), rightBlank = isBlank(right);
        if (leftBlank && rightBlank) continue;
        if (leftBlank) return 1;
        if (rightBlank) return -1;
        const comparison = typeof left === 'number' && typeof right === 'number' ? left - right : collator.compare(String(left), String(right));
        if (comparison) return direction === 'asc' ? comparison : -comparison;
      }
      return a.index - b.index;
    }).map(item => item.row);
  }, [rows, columns, needle, appliedFilters, sorting]);
  const hasError = error !== undefined && error !== null && error !== false;
  const blocked = loading || hasError;
  const pageCount = paginated ? Math.max(1, Math.ceil(filtered.length / size)) : 1;
  const page = !paginated || (criteriaChanged && controlledPage === undefined) ? 1 : Math.min(pageCount, positiveInteger(requestedPage, 1));
  const shownRows = React.useMemo(() => paginated ? filtered.slice((page - 1) * size, page * size) : filtered, [paginated, filtered, page, size]);
  // A virtual grid that fills its parent starts from the default height instead of its rows.
  // It still grows and shrinks to a parent with a height, but without one the rows would
  // stretch the viewport until every row is on screen and rendered.
  const viewportBasis = virtualEnabled && fillHeight && maxHeight === undefined
    && shownRows.length * virtualRowEstimate(virtualOptions, density, cards) > defaultVirtualHeight ? defaultVirtualHeight : undefined;
  const visibleColumns = React.useMemo(() => {
    const visible = columns.filter(column => !hidden.includes(column.id));
    // Keep a usable table when defaults hide every column or the column set changes.
    if (!visible.length && columns.length) visible.push(columns[0]);
    return pinnedFirst(visible);
  }, [columns, hidden]);
  const validIds = React.useMemo(() => new Set(rows.filter(row => !isRowSelectable || isRowSelectable(row)).map(getRowId)), [rows, isRowSelectable, getRowId]);
  const selectedSet = React.useMemo(() => new Set(selected.filter(value => validIds.has(value))), [selected, validIds]);
  const selectableIds = React.useMemo(() => shownRows.filter(row => !isRowSelectable || isRowSelectable(row)).map(getRowId), [shownRows, isRowSelectable, getRowId]);
  const selectedOnPage = React.useMemo(() => selectableIds.filter(value => selectedSet.has(value)).length, [selectableIds, selectedSet]);
  const allOnPage = selectableIds.length > 0 && selectedOnPage === selectableIds.length;
  // Every selectable matching row, including rows on other pages or outside a virtual window.
  const resultSelectableIds = React.useMemo(() => selectable && showSelectAllResults && paginated && !blocked
    ? filtered.filter(row => !isRowSelectable || isRowSelectable(row)).map(getRowId) : [], [selectable, showSelectAllResults, paginated, blocked, filtered, isRowSelectable, getRowId]);
  const selectedInResults = React.useMemo(() => resultSelectableIds.filter(value => selectedSet.has(value)).length, [resultSelectableIds, selectedSet]);
  const allResultsSelected = resultSelectableIds.length > 0 && selectedInResults === resultSelectableIds.length;
  const resultScopeVisible = resultSelectableIds.length > selectableIds.length && (allOnPage || allResultsSelected);
  const count = blocked ? 0 : filtered.length;
  const footerSelectedRows = React.useMemo(() => typeof footer === 'function' && selectable && selectedSet.size
    ? rows.filter(row => selectedSet.has(getRowId(row))) : [], [footer, selectable, selectedSet, rows, getRowId]);
  const sizes = [...new Set([...pageSizeOptions.filter(value => Number.isInteger(value) && value > 0), size])].sort((a, b) => a - b);
  const anyFilters = columns.some(column => column.filter);
  const activeFilters = columns.some(column => column.filter && appliedFilters[column.id] && hasFilter(appliedFilters[column.id]));
  // Cards have no header row for the inputs, so a button opens them above the cards.
  const filterRowVisible = anyFilters && filtersEnabled && (!cards || showColumnFilterToggle || cardFiltersOpen);
  // Criteria without a visible input stay in effect; summarize them so they can be reviewed and removed one at a time.
  const hiddenFilters = columns.flatMap(column => {
    const value = filterRowVisible && visibleColumns.includes(column) ? '' : appliedFilterText(column, appliedFilters[column.id], text);
    return value ? [{column, text: value}] : [];
  });
  const headerRows = filterRowVisible ? 2 : 1;
  const keepRowIds = React.useMemo(() => [...new Set([editing?.rowId, focusedRowId].filter((value): value is string => value != null))], [editing?.rowId, focusedRowId]);
  const shownIds = React.useMemo(() => new Set(shownRows.map(getRowId)), [shownRows, getRowId]);
  const resolvedWidths = React.useMemo(
    () => resolveDataGridColumnWidths(visibleColumns, viewportWidth, getDataGridResizeOverrides(resizes, visibleColumns), selectable ? 52 : 0),
    [visibleColumns, viewportWidth, resizes, selectable],
  );
  const widthById = new Map(visibleColumns.map((column, index) => [column.id, resolvedWidths[index]]));
  const columnWidth = (column: DataGridColumn<T>) => widthById.get(column.id)!;
  const pinnedOffsets = new Map<string, number>();
  let pinnedWidth = selectable ? 52 : 0;
  for (const column of visibleColumns) if (column.pinned === 'start') { pinnedOffsets.set(column.id, pinnedWidth); pinnedWidth += columnWidth(column); }
  // Sticky columns must leave room to show every scrolling column at its minimum width.
  // Otherwise scrolling moves cells underneath them, so pinning is released until the
  // measured viewport is wide enough again. Column widths themselves never change.
  const scrollingMinWidth = visibleColumns.reduce((largest, column) => column.pinned === 'start' ? largest : Math.max(largest, widthBounds(column).min), 0);
  const pinningReleased = pinnedWidth > 0 && viewportWidth !== undefined && viewportWidth - pinnedWidth < scrollingMinWidth;
  const cellStyle = (column: DataGridColumn<T>): React.CSSProperties => ({textAlign:column.align || 'start', ...(column.pinned === 'start' ? {insetInlineStart:pinnedOffsets.get(column.id)} : {})});
  const widthsBefore = (columnIndex: number) => visibleColumns.slice(0, columnIndex).filter(isFluidDataGridColumn)
    .map(column => [column.id, columnWidth(column)] as const);
  const commitResizes = (next: DataGridColumnResizes) => {
    if (next === committedResizes) return;
    if (!columnWidths && !defaultColumnWidths && !onColumnWidthsChange) { setInternalResizes(next); return; }
    // Saved widths must describe the whole layout, so the screen uses exactly what is reported.
    const widths = getDataGridSavedWidths(next);
    if (!columnWidths) setInternalResizes(createDataGridResizes(widths));
    onColumnWidthsChange?.(widths);
  };
  const resetWidth = (column: DataGridColumn<T>) => {
    drag.current = null;
    setDraggedResizes(null);
    if (!committedResizes.has(column.id)) return;
    const next = new Map(committedResizes);
    next.delete(column.id);
    commitResizes(next);
  };
  const endDrag = () => {
    const end = drag.current;
    if (!end) return;
    drag.current = null;
    setDraggedResizes(null);
    if (end.next !== end.resizes) commitResizes(end.next);
  };
  // A separator that disappears with its column cannot report the end of its drag.
  React.useEffect(() => {
    if (!draggedResizes || visibleColumns.some(column => column.id === drag.current?.id)) return;
    drag.current = null;
    setDraggedResizes(null);
  }, [draggedResizes, visibleColumns]);

  const measureViewport = React.useCallback(() => {
    const width = scroll.current?.clientWidth;
    if (width && width > 0) setViewportWidth(width);
    // The whole grid is compared: a scrollbar that only one of the layouts needs changes the
    // viewport width and would switch between them forever.
    const gridWidth = root.current?.offsetWidth;
    if (gridWidth) setNarrow(cardBreakpoint !== undefined && gridWidth < cardBreakpoint);
  }, [cardBreakpoint]);
  // Also measure React commits: a previously hidden tab can be revealed at a
  // different width before ResizeObserver delivers its next notification.
  useClientLayoutEffect(measureViewport);
  useClientLayoutEffect(() => {
    const element = scroll.current;
    const win = element?.ownerDocument.defaultView;
    if (!element || !win) return;
    const Observer = (win as Window & {ResizeObserver?: typeof ResizeObserver}).ResizeObserver;
    const observer = Observer ? new Observer(measureViewport) : null;
    observer?.observe(element);
    if (root.current) observer?.observe(root.current);
    win.addEventListener('resize', measureViewport);
    return () => { observer?.disconnect(); win.removeEventListener('resize', measureViewport); };
  }, [measureViewport]);

  const previousScrollResetKey = React.useRef(scrollResetKey);
  React.useEffect(() => {
    if (Object.is(previousScrollResetKey.current, scrollResetKey)) return;
    previousScrollResetKey.current = scrollResetKey;
    const element = scroll.current;
    if (!element) return;
    element.scrollTop = 0;
    element.scrollLeft = 0;
  }, [scrollResetKey]);

  // Reflect page clamping in the uncontrolled state and notify controlled owners once.
  const clampRequest = React.useRef('');
  React.useEffect(() => {
    const changed = previousCriteria.current !== criteria;
    previousCriteria.current = criteria;
    const alreadyRequested = changed && eventResetCriteria.current === criteria;
    eventResetCriteria.current = null;
    // Rows are missing while loading or after an error. Check the page once they arrive.
    if (!paginated || (blocked && !changed)) return;
    const nextPage = changed ? 1 : page;
    if (requestedPage === nextPage) { clampRequest.current = ''; return; }
    const key = `${criteria}:${requestedPage}:${nextPage}`;
    if (clampRequest.current !== key) { clampRequest.current = key; if (!alreadyRequested) setPage(nextPage); }
  }, [requestedPage, page, criteria, paginated, blocked, setPage]);

  React.useEffect(() => { editorStart.current = editorInput.current?.value ?? ''; }, [editing]);
  /**
   * Leaving an edited cell would discard its draft, so the move is refused and the editor
   * asks to save or cancel first. App changes to rows or controlled props are not refused.
   */
  const keepsDraft = (typing = false) => {
    const input = editorInput.current;
    if (!editing || !input || (input.value === editorStart.current && !input.validity.badInput)) return false;
    setRefusal(previous => ({editing, typing, count: (previous?.count ?? 0) + 1}));
    return true;
  };
  React.useEffect(() => {
    const input = editorInput.current;
    // The next keys of a search or filter must not end up in the draft, so typing moves
    // to the editor group instead of its input.
    if (refusal) (refusal.typing ? input?.closest<HTMLElement>('.idsDataGrid-editor') : input)?.focus();
  }, [refusal]);
  React.useEffect(() => {
    if (editing || !restoreEditor.current) return;
    const key = restoreEditor.current;
    restoreEditor.current = null;
    const button = [...(root.current?.querySelectorAll<HTMLButtonElement>('[data-grid-edit]') || [])].find(item => item.dataset.gridEdit === key);
    (button || scroll.current)?.focus();
  }, [editing]);
  React.useEffect(() => {
    if (editing && (!shownIds.has(editing.rowId) || !visibleColumns.some(column => column.id === editing.columnId) || blocked)) {
      const active = root.current?.ownerDocument.activeElement;
      if (!active || active.tagName === 'BODY' || active.closest('.idsDataGrid-editor')) restoreEditor.current = JSON.stringify([editing.rowId, editing.columnId]);
      setEditing(null);
    }
  }, [editing, shownIds, visibleColumns, blocked]);
  React.useEffect(() => {
    if (!focusedRowId || (!blocked && shownIds.has(focusedRowId))) return;
    const active = root.current?.ownerDocument.activeElement;
    if (!active || active.tagName === 'BODY') scroll.current?.focus();
    setFocusedRowId(null);
  }, [focusedRowId, shownIds, blocked]);

  const resetPageFor = (nextQuery = query, nextSort = sorting, nextFilters = appliedFilters, nextSize = size) => {
    if (!paginated) return;
    eventResetCriteria.current = JSON.stringify([searchable ? searchKey(nextQuery) : '', nextSort, filtersEnabled ? nextFilters : {}, nextSize]);
    setPage(1);
  };
  const changeHidden = (next: readonly string[]) => {
    if (next.length === hidden.length && next.every(value => hidden.includes(value))) return;
    if (editing && next.includes(editing.columnId) && keepsDraft()) return;
    setHidden(next);
  };
  const changeQuery = (next: string) => { setQuery(next); resetPageFor(next); };
  const enabledExportFormats=exportable?[...new Set(exportFormats.filter(format=>format==='csv'||format==='xlsx'))]:[];
  const fileColumns = exportColumns === 'all' ? pinnedFirst([...columns]) : visibleColumns;
  const nothingToExport = !fileColumns.some(isDataGridColumnExported);
  const exportFile = async (format:DataGridExportFormat, exportRows: readonly T[], fileName: string) => {
    setExportError('');
    setExporting(true);
    try {
      const options={rows: exportRows, columns: fileColumns, fileName, messages: text};
      await (format==='xlsx'?downloadDataGridXlsx({...options, sheetName: text.sheetName}):downloadDataGridCsv(options));
    } catch {
      setExportError(text.exportFailed(format==='xlsx'?'Excel':'CSV'));
    } finally {
      setExporting(false);
    }
  };
  const changeFilter = (columnId: string, next: DataGridFilters[string], typing = false) => { if (keepsDraft(typing)) return; const nextFilters = {...filters, [columnId]:next}; setFilters(nextFilters); resetPageFor(query, sorting, nextFilters); };
  const removeHiddenFilter = (columnId: string, button: HTMLElement) => {
    if (keepsDraft()) return;
    const nextFilters = {...filters};
    delete nextFilters[columnId];
    // Keep keyboard users in the summary, or return them to the column menu that hid the column.
    const chips = [...(button.closest('.idsDataGrid-hiddenFilters')?.querySelectorAll<HTMLButtonElement>('[data-ids-remove-filter]') || [])];
    const index = chips.indexOf(button as HTMLButtonElement);
    const target = chips[index + 1] || chips[index - 1]
      || root.current?.querySelector<HTMLElement>(`.idsDataGrid-tools [${cards ? 'data-grid-filters' : 'data-grid-columns'}]`) || root.current;
    setFilters(nextFilters);
    resetPageFor(query, sorting, nextFilters);
    target?.focus({preventScroll:true});
  };
  // The row a Shift range starts from. Selecting many rows at once leaves no row to start from.
  const lastToggled = React.useRef<string | null>(null);
  const selectMany = (values: string[]) => {
    lastToggled.current = null;
    setSelected(values);
  };
  // Adds or removes only the current result; selections outside it remain untouched.
  const toggleResults = () => {
    if (!allResultsSelected) { selectMany([...new Set([...selectedSet, ...resultSelectableIds])]); return; }
    const results = new Set(resultSelectableIds);
    selectMany([...selectedSet].filter(value => !results.has(value)));
    root.current?.querySelector<HTMLElement>(selectAllControl)?.focus({preventScroll:true});
  };
  const finishEditing = (row: T, column: DataGridColumn<T>, value?: string) => {
    if (value !== undefined) onCellEdit?.({row, rowId:getRowId(row), columnId:column.id, value});
    restoreEditor.current = JSON.stringify([getRowId(row), column.id]);
    setEditing(null);
  };
  const applySort = (next: DataGridSort[]) => {
    if (keepsDraft()) return;
    if (controlledSortModel === undefined && controlledSort === undefined) setInternalSortModel(next);
    onSortModelChange?.(next);
    const primary = next[0] ?? null;
    if (primary?.columnId !== sort?.columnId || primary?.direction !== sort?.direction) onSortChange?.(primary);
    resetPageFor(query, next);
  };
  const changeSort = (columnId: string, multiple: boolean) => {
    const current = sorting.find(item => item.columnId === columnId);
    const nextDirection = !current ? 'asc' : current.direction === 'asc' ? 'desc' : null;
    const next:DataGridSort[] = multiple
      ? current ? sorting.flatMap(item => item.columnId !== columnId ? [item] : nextDirection ? [{columnId, direction:nextDirection}] : []) : [...sorting, {columnId, direction:'asc'}]
      : nextDirection ? [{columnId, direction:nextDirection}] : [];
    applySort(next);
  };
  // With Shift, the selectable rows from the last toggled one take the state of this row too.
  const toggleRow = (rowId: string, range: boolean) => {
    const next = new Set(selectedSet), select = !next.has(rowId);
    const from = range ? selectableIds.findIndex(value => value === lastToggled.current) : -1;
    const to = selectableIds.indexOf(rowId);
    for (const value of from < 0 ? [rowId] : selectableIds.slice(Math.min(from, to), Math.max(from, to) + 1)) {
      if (select) next.add(value); else next.delete(value);
    }
    lastToggled.current = rowId;
    setSelected([...next]);
  };
  const togglePage = () => {
    const next = new Set(selectedSet);
    for (const rowId of selectableIds) { if (allOnPage) next.delete(rowId); else next.add(rowId); }
    selectMany([...next]);
  };
  /** Selection by pressing the row itself, in the table and on a card. */
  const rowProps = (row: T, rowIndex: number) => {
    const rowId = getRowId(row);
    const rowClickable = selectable && selectOnRowClick && (!isRowSelectable || isRowSelectable(row));
    return {
      'data-index':virtualEnabled ? rowIndex : undefined, 'data-grid-row-id':rowId,
      'data-selected':selectable && selectedSet.has(rowId) || undefined, 'data-row-selectable':rowClickable || undefined,
      onMouseDown:selectable ? (event: React.MouseEvent<HTMLElement>) => {
      // Shift+press would extend the text selection over the rows the click is about to select.
      const target = event.target as Element;
      if (!event.shiftKey || !target.closest('.idsDataGrid-selectCell, .idsDataGrid-cardSelect') && (!rowClickable || isRowControl(target))) return;
      event.preventDefault();
      event.currentTarget.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus({preventScroll:true});
    } : undefined,
      onClick:rowClickable ? (event: React.MouseEvent<HTMLElement>) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (isRowControl(event.target as Element)) return;
      const selection = event.currentTarget.ownerDocument.defaultView?.getSelection();
      if (!event.shiftKey && selection && !selection.isCollapsed && (event.currentTarget.contains(selection.anchorNode) || event.currentTarget.contains(selection.focusNode))) return;
      toggleRow(rowId, event.shiftKey);
      event.currentTarget.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus({preventScroll:true});
    } : undefined,
    };
  };
  const renderCheckbox = (row: T) => {
    const rowId = getRowId(row);
    return <Checkbox data-ids-mark-only="true" label={<span className="idsDataGrid-visuallyHidden">{text.selectRow(String(getRowLabel ? getRowLabel(row) : rowId))}</span>} checked={selectedSet.has(rowId)} disabled={!!isRowSelectable && !isRowSelectable(row)} onChange={event => toggleRow(rowId, (event.nativeEvent as MouseEvent).shiftKey)} />;
  };
  /** The value of a column with its edit button, or the editor in its place. */
  const renderValue = (row: T, column: DataGridColumn<T>) => {
    const rowId = getRowId(row);
    if (editing?.rowId === rowId && editing.columnId === column.id) return <DataGridEditorNoticeContext.Provider value={refusal?.editing === editing ? text.unsavedEdit ?? '' : ''}><DataGridCellEditor ref={editorInput} value={String(column.accessor(row) ?? '')} label={column.header} type={column.editor} validate={column.validate ? value => column.validate!(value, row) : undefined} onCommit={value => finishEditing(row, column, value)} onCancel={() => finishEditing(row, column)} /></DataGridEditorNoticeContext.Provider>;
    const editable = !!onCellEdit && (typeof column.editable === 'function' ? column.editable(row) : !!column.editable);
    const content = column.cell ? column.cell(row) : column.accessor(row) ?? <span className="idsDataGrid-emptyValue">—</span>;
    const editButton = editable && <IconButton type="button" className="idsDataGrid-editButton" data-grid-edit={JSON.stringify([rowId,column.id])} label={text.editCell(String(getRowLabel ? getRowLabel(row) : rowId), column.header)} onClick={() => { if (!keepsDraft()) setEditing({rowId,columnId:column.id,cards}); }}><EditIcon /></IconButton>;
    // A card has room for the whole value.
    return column.truncate && !cards ? <DataGridTruncatedCell action={editButton}>{content}</DataGridTruncatedCell> : <div className="idsDataGrid-cellContent"><span>{content}</span>{editButton}</div>;
  };
  const position = (rowIndex: number) => (paginated ? (page - 1) * size : 0) + rowIndex + 1;
  const renderRow = (row: T, rowIndex: number, measure?: (element: HTMLElement | null) => void) =>
    <TableRow key={getRowId(row)} ref={measure} {...rowProps(row, rowIndex)} className={classNames?.row} aria-rowindex={virtualEnabled ? position(rowIndex) + headerRows : undefined}>
      {selectable && <TableCell className={`idsDataGrid-selectCell${classNames?.cell ? ` ${classNames.cell}` : ''}`}>{renderCheckbox(row)}</TableCell>}
      {visibleColumns.map(column => <TableCell key={column.id} data-pinned={column.pinned} className={column.pinned === 'start' ? `idsDataGrid-pinned${classNames?.cell ? ` ${classNames.cell}` : ''}` : classNames?.cell} style={cellStyle(column)}>{renderValue(row, column)}</TableCell>)}
    </TableRow>;
  const slots = cards ? cardSlots(visibleColumns) : undefined;
  const renderCard = (row: T, rowIndex: number, measure?: (element: HTMLElement | null) => void) => slots &&
    <li key={getRowId(row)} ref={measure} {...rowProps(row, rowIndex)} className={`idsDataGrid-card${classNames?.row ? ` ${classNames.row}` : ''}`} aria-setsize={virtualEnabled ? filtered.length : undefined} aria-posinset={virtualEnabled ? position(rowIndex) : undefined}>
      {selectable && <div className="idsDataGrid-cardSelect">{renderCheckbox(row)}</div>}
      <div className="idsDataGrid-cardBody">
        {(slots.title.length > 0 || slots.aside.length > 0) && <div className="idsDataGrid-cardHead">
          {slots.title.length > 0 && <div className="idsDataGrid-cardTitle">{slots.title.map(column => <React.Fragment key={column.id}>{renderValue(row, column)}</React.Fragment>)}</div>}
          {slots.aside.length > 0 && <div className="idsDataGrid-cardAside">{slots.aside.map(column => <div key={column.id}><span className="idsDataGrid-visuallyHidden">{column.header}</span>{renderValue(row, column)}</div>)}</div>}
        </div>}
        {slots.field.length > 0 && <dl className="idsDataGrid-cardFields">{slots.field.map(column => <React.Fragment key={column.id}><dt>{column.header}</dt><dd>{renderValue(row, column)}</dd></React.Fragment>)}</dl>}
        {slots.action.length > 0 && <div className="idsDataGrid-cardActions">{slots.action.map(column => <React.Fragment key={column.id}>{renderValue(row, column)}</React.Fragment>)}</div>}
      </div>
    </li>;
  const renderFilter = (column: DataGridColumn<T>) => {
    const filter = filters[column.id];
    const range = typeof filter === 'object' && filter !== null && !Array.isArray(filter) ? filter : undefined;
    return column.filter === 'text' ? <input className="idsField-input" aria-label={text.filter(column.header)} placeholder={text.filterContains} value={typeof filter === 'string' ? filter : ''} onChange={event => changeFilter(column.id, event.target.value, true)} /> : column.filter === 'select' ? <Select classNames={{trigger:"idsDataGrid-filterTrigger"}} hideLabel size={toolbarSize} label={text.filter(column.header)} placeholder={text.filterAll} popupStrategy="fixed" value={typeof filter === 'string' && filter ? `option:${filter}` : 'all'} onValueChange={value => changeFilter(column.id, value === 'all' ? '' : value.slice(7))} options={[{value:'all',label:text.filterAll}, ...(column.filterOptions || []).map(option => ({...option,value:`option:${option.value}`}))]} /> : column.filter === 'multi-select' ? <MultiSelect key={refusal?.count} classNames={{trigger:"idsDataGrid-filterTrigger"}} hideLabel size={toolbarSize} searchable maxVisibleLabels={1} label={text.filter(column.header)} placeholder={text.filterAll} popupStrategy="fixed" value={Array.isArray(filter) ? filter.map(value => `option:${value}`) : []} onValueChange={values => changeFilter(column.id, values.map(value => value.slice(7)))} options={(column.filterOptions || []).map(option => ({...option,value:`option:${option.value}`}))} /> : column.filter === 'number' ? <div className="idsDataGrid-numberFilter"><input className="idsField-input" type="number" step="any" aria-label={text.filterMin(column.header)} placeholder={text.minPlaceholder} value={range?.min ?? ''} onChange={event => changeFilter(column.id, {...range, min:event.target.value}, true)} /><span aria-hidden="true">–</span><input className="idsField-input" type="number" step="any" aria-label={text.filterMax(column.header)} placeholder={text.maxPlaceholder} value={range?.max ?? ''} onChange={event => changeFilter(column.id, {...range, max:event.target.value}, true)} /></div> : column.filter === 'date' ? <DateRangePicker key={refusal?.count} hideLabel size={toolbarSize} label={text.filter(column.header)} startLabel={text.filterFrom(column.header)} endLabel={text.filterTo(column.header)} value={[range?.min || null, range?.max || null]} onValueChange={([min, max]) => changeFilter(column.id, {...(min && {min}), ...(max && {max})})} /> : null;
  };
  const columnCount = Math.max(1, visibleColumns.length + (selectable ? 1 : 0));
  const status = loading ? text.loading : hasError ? text.loadFailed : !rows.length ? (typeof emptyMessage === 'object' ? text.empty : emptyMessage) : !count ? text.noResults : paginated ? text.pageRange((page - 1) * size + 1, Math.min(page * size, count), count) : text.itemCount(count);
  // The table body shows the same sentence then, so the footer keeps its space and only announces it.
  const statusInBody = loading || (!hasError && !count);
  const footerStatus = <p className={footer === undefined ? `idsDataGrid-status${statusInBody ? ' idsDataGrid-statusAnnounced' : ''}` : 'idsDataGrid-visuallyHidden'} id={`${id}-status`} role="status" aria-live="polite" aria-atomic="true">{status}{selectable && selectedSet.size > 0 ? ` · ${text.selectedCount(selectedSet.size)}` : ''}</p>;
  const footerContent = typeof footer === 'function' ? footer({
    totalCount: rows.length, filteredCount: count, selectedCount: selectable ? selectedSet.size : 0,
    filteredRows: blocked ? [] : filtered, pageRows: blocked ? [] : shownRows, selectedRows: footerSelectedRows,
    page, pageCount, pageSize: size, pagination: paginated, loading, hasError,
  }) : footer;
  const resetConditions: React.MouseEventHandler<HTMLElement> = event => {
    if (keepsDraft()) return;
    focusAfterReset(event.currentTarget);
    setQuery('');
    setFilters({});
    resetPageFor('', sorting, {});
  };
  const renderState = () => {
    if (loading) return <><DecorativeRing /><p>{text.loading}</p></>;
    if (hasError) return <><p>{error}</p>{onRetry && <Button variant="outline" onClick={onRetry}>{text.retry}</Button>}</>;
    if (rows.length && (needle || activeFilters)) {
      if (EmptyState) return <EmptyState reason="noResults" message={text.noResults} onReset={resetConditions} />;
      return <><SearchIcon /><strong className="idsDataGrid-noResults">{text.noResults}</strong><p>{text.noResultsHint}</p><Button variant="outline" onClick={resetConditions}>{text.resetConditions}</Button></>;
    }
    return EmptyState ? <EmptyState reason="empty" message={emptyMessage} /> : <><GridIcon /><p>{emptyMessage}</p></>;
  };
  const stateContent = !blocked && EmptyState === null ? null : (
    <div className="idsDataGrid-state" style={{width:viewportWidth ?? '100%'}}>{renderState()}</div>
  );
  const changePage = (next: number) => {
    if (!paginated || blocked || !Number.isInteger(next) || next < 1 || next > pageCount || next === page || keepsDraft()) return;
    setPage(next);
  };
  const showFooter = footer === undefined || (footerContent != null && typeof footerContent !== 'boolean');

  const clearSelection = () => {
    selectMany([]);
    const target = root.current?.querySelector<HTMLElement>(selectAllControl)
      || root.current?.querySelector<HTMLElement>('.idsDataGrid-search input') || root.current;
    target?.focus({preventScroll:true});
  };

  const bodyProps = {
    enabled:virtualEnabled && !blocked && count > 0, rows:shownRows, getRowId, scrollRef:scroll, headerRef:header, prepareScrollRef:prepareScroll,
    keepRowIds, options:virtualOptions, density, headerRows, maxHeight:virtualMaxHeight, columnCount,
    resetKey:JSON.stringify([criteria, paginated ? page : 'all', virtualEnabled && [blocked, !cards && headerRows], scrollResetKey]),
    measureKey:JSON.stringify([density, resolvedWidths, visibleColumns.map(column => column.id), headerRows]),
    onFocusCapture:(event: React.FocusEvent<HTMLElement>) => {
    const row = (event.target as HTMLElement).closest<HTMLElement>('[data-grid-row-id]');
    if (row?.dataset.gridRowId) setFocusedRowId(row.dataset.gridRowId);
  },
    onBlurCapture:(event: React.FocusEvent<HTMLElement>) => {
    if (!event.relatedTarget || !event.currentTarget.contains(event.relatedTarget as Node)) setFocusedRowId(null);
  },
  };
  const selectAll = selectable && <Checkbox data-ids-mark-only={!cards || undefined} label={cards ? paginated ? text.selectPage : text.selectResults : <span className="idsDataGrid-visuallyHidden">{paginated ? text.selectPage : text.selectResults}</span>} checked={allOnPage} indeterminate={selectedOnPage > 0 && !allOnPage} disabled={blocked || !selectableIds.length} onChange={togglePage} />;
  // A hidden column that sorts the rows stays in the list, so its order can be seen and changed.
  const sortOptions = cards ? columns.filter(column => column.sortable !== false && (visibleColumns.includes(column) || column.id === sort?.columnId)) : [];

  // Secondary tools stay neutral so the title and data read first. A pressed toggle fills
  // with primary, which keeps its state at 3:1 or more against the toolbar in both themes.
  const canExport = enabledExportFormats.length > 0 && !blocked && count > 0 && !exporting && !nothingToExport;
  const canExportSelected = enabledExportFormats.length > 0 && selectable && selectedSet.size > 0 && !blocked && !exporting && !nothingToExport;
  const toolbarItems: Record<DataGridToolbarItem, React.ReactNode> = {
    search: searchable && <TextField hideLabel size={toolbarSize} className={`idsDataGrid-search${classNames?.search ? ` ${classNames.search}` : ''}`} label={searchLabel} type="search" clearable={false} placeholder={text.searchPlaceholder} value={query} onChange={event => { if (!keepsDraft(true)) changeQuery(event.target.value); }} prefix={<SearchIcon />} prefixDecorative action={query ? <button className="idsField-action" type="button" aria-label={text.clearSearch} onClick={event => { if (keepsDraft()) return; focusAfterReset(event.currentTarget); changeQuery(''); }}><XIcon /></button> : undefined} />,
    selection: selectable && (selectedSet.size > 0 ? <div className={`idsDataGrid-selection${classNames?.selection ? ` ${classNames.selection}` : ''}`}>
      <div className="idsDataGrid-selectionActions">
        {selectionActions}
        {enabledExportFormats.length > 0 && <span className="idsDataGrid-selectionLabel">{text.selectedRows}</span>}
        {enabledExportFormats.map(format=><Tooltip key={format} content={text.exportSelectedTooltip(format==='xlsx'?'Excel':'CSV')}><Button variant="ghost" iconOnly aria-label={text.exportSelected(format==='xlsx'?'Excel':'CSV')} disabled={!canExportSelected} aria-busy={exporting || undefined} onClick={() => exportFile(format,rows.filter(row => selectedSet.has(getRowId(row))),dataGridFileName(exportFileName,format).replace(/\.(csv|xlsx)$/i,`-selected.${format}`))}>{format==='xlsx' ? <ExcelIcon /> : <DownloadIcon />}</Button></Tooltip>)}
        <Tooltip content={text.clearSelection}><Button variant="ghost" iconOnly aria-label={text.clearSelection} onClick={clearSelection}><XIcon /></Button></Tooltip>
      </div>
    </div> : <div className={`idsDataGrid-selectionSpace${classNames?.selection ? ` ${classNames.selection}` : ''}`} aria-hidden="true">
      {enabledExportFormats.length > 0 && <span className="idsDataGrid-selectionLabel">{text.selectedRows}</span>}
      {Array.from({length:enabledExportFormats.length + 1}, (_, index) => <span key={index} />)}
    </div>),
    columnFilters: cards && anyFilters && !showColumnFilterToggle ? <Tooltip content={text.columnFilters}>
      <Button color="secondary" variant="outline" iconOnly data-grid-filters="true" aria-label={text.columnFilters} aria-expanded={cardFiltersOpen} aria-controls={filterRowVisible ? `${id}-filters` : undefined} disabled={blocked} onClick={() => setCardFiltersOpen(!cardFiltersOpen)}><FilterIcon /></Button>
    </Tooltip> : showColumnFilterToggle && anyFilters && <Tooltip content={filtersEnabled ? text.hideColumnFilters : text.showColumnFilters}>
      <Button color={filtersEnabled ? 'primary' : 'secondary'} variant={filtersEnabled ? 'default' : 'outline'} iconOnly data-ids-filled-toggle="true" data-grid-filters="true" aria-label={text.columnFilters} aria-pressed={filtersEnabled} aria-controls={filterRowVisible ? `${id}-filters` : undefined} disabled={blocked} onClick={() => {
        if (keepsDraft()) return;
        setColumnFiltersEnabled(!filtersEnabled);
        if (filtersEnabled) { setFilters({}); resetPageFor(query, sorting, {}); }
      }}><FilterIcon /></Button>
    </Tooltip>,
    density: showDensityToggle && (controlledDensity === undefined || !!onDensityChange) && <Tooltip content={density === 'compact' ? text.useDefaultRows : text.useCompactRows}>
      <Button color={density === 'compact' ? 'primary' : 'secondary'} variant={density === 'compact' ? 'default' : 'outline'} iconOnly data-ids-filled-toggle="true" aria-label={text.compactRows} aria-pressed={density === 'compact'} disabled={blocked} onClick={() => setDensity(density === 'compact' ? 'default' : 'compact')}>
        {density === 'compact' ? <RowsCompactIcon /> : <RowsComfortableIcon />}
      </Button>
    </Tooltip>,
    columns: showColumnVisibility && columns.length > 1 && <Popover data-ids-columns-menu="true" classNames={{popup: "idsDataGrid-columnsPopup"}} placement="bottom-end" trigger={<IconButton variant="outline" color="secondary" data-grid-columns="true" label={text.visibleColumns} tooltip={text.visibleColumns}><ColumnsIcon /></IconButton>} label={text.visibleColumnsGroup(label)}>
      <ControlSizeContext.Provider value="md"><div className="idsControl idsDataGrid-columnOptions" data-size="md"><strong>{text.visibleColumnsTitle}</strong><p>{text.visibleColumnsHint}</p>{columns.map(column => {
        const checked = visibleColumns.some(item => item.id === column.id);
        return <Checkbox key={column.id} className="idsDataGrid-columnChoice" classNames={{label:"idsDataGrid-columnLabel"}} label={column.header} checked={checked} disabled={checked && visibleColumns.length === 1} onChange={() => changeHidden(checked ? [...hidden, column.id] : hidden.filter(value => value !== column.id))} />;
      })}
      {/* Only the column visibility changes: criteria, selection, page and resized widths stay.
          The button stays enabled so keyboard focus remains on it inside the popover. */}
      <Button className="idsDataGrid-columnReset" variant="outline" color="secondary" onClick={() => changeHidden(initialHidden)}>{text.resetColumns}</Button>
      </div></ControlSizeContext.Provider>
    </Popover>,
    export: <>{enabledExportFormats.map(format=><Tooltip key={format} content={text.exportAllTooltip(format==='xlsx'?'Excel':'CSV')}><Button color="secondary" variant="outline" iconOnly aria-label={text.exportAll(format==='xlsx'?'Excel':'CSV')} disabled={!canExport} aria-busy={exporting || undefined} onClick={() => exportFile(format,filtered,dataGridFileName(exportFileName,format))}>{format==='xlsx' ? <ExcelIcon /> : <DownloadIcon />}</Button></Tooltip>)}</>,
    resetFilters: activeFilters && <Button variant="ghost" onClick={event => { if (keepsDraft()) return; focusAfterReset(event.currentTarget); setFilters({}); resetPageFor(query, sorting, {}); }}>{text.resetFilters}</Button>,
    actions: toolbarActions != null && <div className={`idsDataGrid-toolbarActions${classNames?.toolbarActions ? ` ${classNames.toolbarActions}` : ''}`}>{toolbarActions}</div>,
  };

  const heading = <div className="idsDataGrid-heading"><strong>{label}</strong><span className={selectable && selectedSet.size > 0 ? 'idsDataGrid-selectionCount' : undefined}>{selectable && selectedSet.size > 0 ? text.selectedCount(selectedSet.size) : text.itemCount(rows.length)}</span></div>;
  const order = resolveDataGridToolbarOrder(toolbarOrder);
  const showToolbar = Toolbar !== null || hiddenFilters.length > 0 || resultScopeVisible || exportError;

  return <div {...dataAttributes(rest)} {...focusEvents} ref={root} id={rootId} className={gridClasses({ density, fillHeight, showSideBorders, className })} tabIndex={-1} role="group" aria-label={label} data-density={density} data-virtualized={virtualEnabled || undefined} data-fill-height={fillHeight || undefined} data-layout={cards ? 'cards' : undefined} data-pinning={!cards && pinningReleased ? 'released' : undefined}>
    <p className="idsDataGrid-visuallyHidden" id={`${id}-sort-help`}>{text.sortHelp}</p>
    <p className="idsDataGrid-visuallyHidden" id={`${id}-resize-help`}>{text.resizeHelp}</p>
    {showToolbar && <div className={`idsDataGrid-toolbar${classNames?.toolbar ? ` ${classNames.toolbar}` : ''}`}>
      {Toolbar === undefined && heading}
      {Toolbar !== null && <div className={`idsControl idsDataGrid-tools${classNames?.tools ? ` ${classNames.tools}` : ''}`} data-size={toolbarSize}>
        <ControlSizeContext.Provider value={toolbarSize}>
          {Toolbar ? (
            <Toolbar heading={heading} tools={toolbarItems} order={order} selectedCount={selectable ? selectedSet.size : 0}
              loading={loading} hasError={hasError} canExport={canExport} canExportSelected={canExportSelected} />
          ) : order.map(item => <React.Fragment key={item}>{toolbarItems[item]}</React.Fragment>)}
        </ControlSizeContext.Provider>
      </div>}
      {hiddenFilters.length > 0 && <div className="idsDataGrid-hiddenFilters" role="group" aria-labelledby={`${id}-hidden-filters`}>
        <span id={`${id}-hidden-filters`}>{cards ? text.appliedFilters : text.hiddenFilters}</span>
        {hiddenFilters.map(({column, text: value}) => <Chip key={column.id} data-ids-remove-filter="true" className="idsDataGrid-filterChip" size={toolbarSize} closable disabled={blocked} closeLabel={text.removeFilter(column.header, value)} onClose={event => removeHiddenFilter(column.id, event.currentTarget)}>{`${column.header} · ${value}`}</Chip>)}
      </div>}
      {resultScopeVisible && <div className="idsDataGrid-selectionScope" role="group" aria-label={text.selectionScope}>
        <p aria-live="polite">{allResultsSelected ? text.allResultsSelected(resultSelectableIds.length) : selectedInResults > selectedOnPage ? text.someResultsSelected(resultSelectableIds.length, selectedInResults) : text.pageSelected(selectedOnPage)}</p>
        <Button variant="ghost" size={toolbarSize} onClick={toggleResults}>{allResultsSelected ? text.clearResultSelection : text.selectAllResults(resultSelectableIds.length)}</Button>
      </div>}
      {exportError && <p className="idsDataGrid-exportError" role="alert">{exportError}</p>}
    </div>}

    {cards && filterRowVisible && <div className="idsControl idsDataGrid-cardFilters" id={`${id}-filters`} data-size={toolbarSize} role="group" aria-label={text.columnFilters}>
      {visibleColumns.filter(column => column.filter).map(column => <div key={column.id}><span aria-hidden="true">{column.header}</span>{renderFilter(column)}</div>)}
    </div>}
    {cards && (selectable || sortOptions.length > 0) && <div className="idsControl idsDataGrid-cardBar" data-size={toolbarSize}>
      {selectAll}
      {sortOptions.length > 0 && <div className="idsDataGrid-cardSort">
        <Select className="idsDataGrid-sortField" hideLabel size={toolbarSize} label={text.sortBy} popupStrategy="fixed" disabled={blocked} value={sort ? `column:${sort.columnId}` : 'none'} onValueChange={value => applySort(value === 'none' ? [] : [{columnId:value.slice(7), direction:'asc'}])} options={[{value:'none',label:text.unsorted}, ...sortOptions.map(column => ({value:`column:${column.id}`,label:column.header}))]} />
        {sort && <IconButton size={toolbarSize} variant="outline" color="secondary" label={text.sortDirection(sort.direction === 'desc')} tooltip={text.sortDirection(sort.direction === 'desc')} disabled={blocked} onClick={() => applySort(sorting.map((item, index) => index ? item : {...item, direction:item.direction === 'asc' ? 'desc' : 'asc'}))}>{sort.direction === 'asc' ? <ArrowUpIcon /> : <ArrowDownIcon />}</IconButton>}
      </div>}
    </div>}
    <div className={`idsDataGrid-viewport${classNames?.viewport ? ` ${classNames.viewport}` : ''}`} style={{maxHeight:viewportMaxHeight, flexBasis:viewportBasis}}>
    <TableContainer data-ids-outer-frame="true" id={`${id}-scroll`} ref={scroll} className={`idsDataGrid-scroll${classNames?.scroll ? ` ${classNames.scroll}` : ''}`} label={cards ? label : text.table(label)} tabIndex={cards && viewportMaxHeight === undefined && !fillHeight ? -1 : 0} aria-busy={loading} style={{...(virtualEnabled ? {overflowAnchor:'none'} : {}), ...(pinnedWidth && !cards ? {'--_ids-data-grid-pinned-width':`${pinnedWidth}px`} : {})} as React.CSSProperties}>
      {cards ? blocked || !count ? stateContent : <DataGridBody {...bodyProps} cards label={label} renderRow={renderCard} /> : <Table size={density === 'compact' ? 'sm' : 'md'} interactive showColumnDividers={showColumnDividers} aria-rowcount={virtualEnabled ? headerRows + (blocked || !count ? 1 : filtered.length) : undefined} aria-colcount={virtualEnabled ? columnCount : undefined} className={`idsDataGrid-table${classNames?.table ? ` ${classNames.table}` : ''}`} style={{width:visibleColumns.reduce((sum, column) => sum + columnWidth(column), selectable ? 52 : 0)}}>
        <caption className="idsDataGrid-visuallyHidden">{label}</caption>
        <colgroup>{selectable && <col className="idsDataGrid-selectColumn" />}{visibleColumns.map(column => <col key={column.id} style={{width:columnWidth(column)}} />)}</colgroup>
        <TableHeader ref={header}><TableRow aria-rowindex={virtualEnabled ? 1 : undefined}>
          {selectable && <TableHeaderCell scope="col" className={`idsDataGrid-selectCell${classNames?.headerCell ? ` ${classNames.headerCell}` : ''}`}>{selectAll}</TableHeaderCell>}
          {visibleColumns.map((column, columnIndex) => {
            const sortIndex = sorting.findIndex(item => item.columnId === column.id);
            const currentSort = sorting[sortIndex];
            return <TableHeaderCell key={column.id} scope="col" data-pinned={column.pinned} className={column.pinned === 'start' ? `idsDataGrid-pinned${classNames?.headerCell ? ` ${classNames.headerCell}` : ''}` : classNames?.headerCell} style={cellStyle(column)} aria-sort={column.sortable === false || sortIndex > 0 ? undefined : currentSort ? currentSort.direction === 'asc' ? 'ascending' : 'descending' : 'none'}>
            {column.sortable === false ? column.header : <><button className="idsDataGrid-sort" type="button" disabled={blocked} aria-describedby={`${id}-sort-help ${id}-sort-${columnIndex}`} onClick={event => changeSort(column.id, event.shiftKey)}><span>{column.header}</span>{currentSort && <span className="idsDataGrid-sortIcon" aria-hidden="true">{currentSort.direction === 'asc' ? <ArrowUpIcon /> : <ArrowDownIcon />}{sorting.length > 1 && <span className="idsDataGrid-sortPriority">{sortIndex + 1}</span>}</span>}</button><span className="idsDataGrid-visuallyHidden" id={`${id}-sort-${columnIndex}`}>{currentSort ? text.sortState(sortIndex + 1, currentSort.direction === 'asc') : text.unsorted}</span></>}
            {column.resizable !== false && <span className="idsDataGrid-resize" role="separator" aria-label={text.columnWidth(column.header)} aria-orientation="vertical" aria-valuenow={columnWidth(column)} aria-valuemin={widthBounds(column).min} aria-valuemax={widthBounds(column).max} aria-describedby={`${id}-resize-help`} title={text.resizeHint} tabIndex={0} onDoubleClick={() => resetWidth(column)} onKeyDown={event => {
              if (event.key === 'Enter') {
                event.preventDefault(); event.stopPropagation(); resetWidth(column); return;
              }
              const step = event.shiftKey ? 1 : 10;
              if (['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
                event.preventDefault(); event.stopPropagation();
                const startWidth = columnWidth(column);
                const bounds = widthBounds(column);
                const width = event.key === 'Home' ? bounds.min : event.key === 'End' ? bounds.max : startWidth + (event.key === 'ArrowLeft' ? -step : step);
                commitResizes(resizeDataGridColumn(committedResizes, column, startWidth, width, widthsBefore(columnIndex)));
              }
            }} onPointerDown={event => {
              if (event.button !== 0) return;
              event.preventDefault(); event.currentTarget.focus(); event.currentTarget.setPointerCapture?.(event.pointerId);
              drag.current = {
                id:column.id, startX:event.clientX, startWidth:columnWidth(column), resizes:committedResizes, next:committedResizes,
                leadingWidths:widthsBefore(columnIndex),
                direction:event.currentTarget.ownerDocument.defaultView?.getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1,
              };
            }} onPointerMove={event => {
              const start = drag.current;
              if (start?.id !== column.id) return;
              const width = start.startWidth + (event.clientX - start.startX) * start.direction;
              start.next = resizeDataGridColumn(start.resizes, column, start.startWidth, width, start.leadingWidths);
              setDraggedResizes(start.next);
            }} onPointerUp={event => { endDrag(); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={endDrag} onLostPointerCapture={endDrag} />}
          </TableHeaderCell>; })}
        </TableRow>{filterRowVisible && <TableRow id={`${id}-filters`} className="idsControl idsDataGrid-filterRow" data-size={toolbarSize} aria-rowindex={virtualEnabled ? 2 : undefined}>{selectable && <TableCell className="idsDataGrid-selectCell" />}{visibleColumns.map(column => <TableCell key={column.id} className={column.pinned === 'start' ? 'idsDataGrid-pinned' : undefined} style={cellStyle(column)}>{renderFilter(column)}</TableCell>)}</TableRow>}</TableHeader>
        <DataGridBody {...bodyProps} renderRow={renderRow} emptyContent={blocked || !count ? <TableRow key="state" aria-rowindex={virtualEnabled ? headerRows + 1 : undefined}><TableCell className="idsDataGrid-stateCell" colSpan={Math.max(1, visibleColumns.length + (selectable ? 1 : 0))}>{stateContent}</TableCell></TableRow> : undefined} />
      </Table>}
    </TableContainer>
    <TableScrollbars key={cards ? 'cards' : 'table'} enabled={!blocked && count > 0} headerRef={header} scrollRef={scroll} prepareScrollRef={prepareScroll} viewportWidth={viewportWidth} controls={`${id}-scroll`} label={label} />
    </div>
    {footer !== undefined && footerStatus}
    {showFooter && <div className={`idsDataGrid-footer${footer === undefined ? '' : ' idsDataGrid-customFooter'}${classNames?.footer ? ` ${classNames.footer}` : ''}`}>
      {footer === undefined ? <>{footerStatus}
      {paginated && <div className="idsDataGrid-pageTools"><div className="idsDataGrid-pageSize"><Select className="idsDataGrid-pageField" classNames={{trigger:"idsDataGrid-pageTrigger",popup:"idsDataGrid-pagePopup"}} size="md" label={text.rowsPerPage} value={String(size)} disabled={blocked} popupStrategy="fixed" onValueChange={value => { if (keepsDraft()) return; setPageSize(Number(value)); resetPageFor(query, sorting, filters, Number(value)); }} options={sizes.map(value => ({value:String(value),label:text.pageSize(value)}))} /></div>
        {!blocked && PageNavigation !== null && (PageNavigation ? (
          <PageNavigation label={text.pagination(label)} page={page} pageCount={pageCount}
            canPrevious={page > 1} canNext={page < pageCount} onPageChange={changePage} />
        ) : <Pagination data-ids-condense="true" page={page} pageCount={pageCount} onPageChange={changePage} aria-label={text.pagination(label)} />)}
      </div>}</> : footerContent}
    </div>}
  </div>;
}) as <T>(
  props: DataGridProps<T> & React.RefAttributes<HTMLDivElement>
) => React.ReactElement | null;
