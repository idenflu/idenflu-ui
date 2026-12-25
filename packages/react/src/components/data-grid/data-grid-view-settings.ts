import { resolveDataGridColumnOrder } from './data-grid-column-layout';

/** 이름을 붙여 저장할 수 있는 열 배치와 밀도입니다. 조회 조건과 행 선택, 데이터는 포함하지 않습니다. */
export interface DataGridViewSettings {
  /** 숨긴 열 ID입니다. hiddenColumnIds에 전달합니다. */
  hiddenColumnIds: string[];
  /** 열 ID별 너비(px)입니다. columnWidths에 전달합니다. */
  columnWidths: Record<string, number>;
  /** 이 보기를 저장할 때 있던 모든 열의 순서입니다. columnOrder에 전달합니다. */
  columnOrder: string[];
  /** 열 ID별로 고정한 쪽입니다. pinDataGridColumns로 columns에 적용합니다. */
  pinnedColumns: Record<string, 'start' | 'end'>;
  /** 행 밀도입니다. density에 전달합니다. */
  density: 'default' | 'compact';
}

interface ViewColumn {
  id: string;
  pinned?: 'start' | 'end';
}

const record = (value: unknown): Record<string, unknown> | undefined =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
const idList = (value: unknown): string[] | undefined =>
  Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string'))] : undefined;
const entries = <V,>(value: unknown, accept: (item: unknown) => item is V) =>
  Object.entries(record(value) ?? {}).filter((entry): entry is [string, V] => accept(entry[1]));
const isWidth = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;
const isEdge = (value: unknown): value is 'start' | 'end' => value === 'start' || value === 'end';

/**
 * 저장소에서 읽은 값을 현재 열에 맞는 보기로 바꿉니다. 형식이 잘못된 항목은 defaults로 바꾸고 중복 ID는
 * 하나만 남깁니다. 지금 없는 열의 설정은 유지해 열이 돌아오면 다시 적용합니다. 보기를 저장한 뒤 추가된 열은
 * defaults의 표시와 고정 상태를 따르므로 기본으로 숨긴 열이 나타나지 않습니다. 권한이 없는 열은 앱에서
 * columns에 넣지 않아야 합니다.
 */
export function normalizeDataGridView(saved: unknown, columns: readonly ViewColumn[], defaults: Partial<DataGridViewSettings> = {}): DataGridViewSettings {
  const source = record(saved) ?? {}, columnIds = columns.map(column => column.id);
  const defaultHidden = defaults.hiddenColumnIds ?? [];
  const defaultPins = defaults.pinnedColumns ? entries(defaults.pinnedColumns, isEdge) : columns.flatMap(({id, pinned}) => pinned ? [[id, pinned] as [string, 'start' | 'end']] : []);
  const order = idList(source.columnOrder), hidden = idList(source.hiddenColumnIds);
  // The saved order lists every column that the view knew.
  const isNew = (id: string) => !!order && !order.includes(id);
  return {
    hiddenColumnIds: hidden ? [...new Set([...hidden, ...defaultHidden.filter(isNew)])] : [...defaultHidden],
    columnWidths: Object.fromEntries(entries(record(source.columnWidths) ?? defaults.columnWidths, isWidth)),
    columnOrder: resolveDataGridColumnOrder(columnIds, order ?? defaults.columnOrder ?? []),
    pinnedColumns: Object.fromEntries(record(source.pinnedColumns) ? [...defaultPins.filter(([id]) => isNew(id)), ...entries(source.pinnedColumns, isEdge)] : defaultPins),
    density: source.density === 'compact' || source.density === 'default' ? source.density : defaults.density ?? 'default',
  };
}

/** 보기의 고정 상태를 columns에 적용합니다. pinnedColumns에 없는 열은 고정하지 않습니다. */
export function pinDataGridColumns<C extends ViewColumn>(columns: readonly C[], pinnedColumns: Readonly<Record<string, 'start' | 'end'>>): C[] {
  const pins = new Map(Object.entries(pinnedColumns));
  return columns.map(column => column.pinned === pins.get(column.id) ? column : {...column, pinned:pins.get(column.id)});
}

/** 두 보기의 배치와 밀도가 같은지 비교합니다. 숨긴 순서나 너비를 바꾼 순서는 구분하지 않습니다. */
export function isSameDataGridView(a: DataGridViewSettings, b: DataGridViewSettings): boolean {
  const key = ({hiddenColumnIds, columnWidths, columnOrder, pinnedColumns, density}: DataGridViewSettings) => JSON.stringify([
    [...hiddenColumnIds].sort(), Object.entries(columnWidths).sort(), columnOrder, Object.entries(pinnedColumns).sort(), density,
  ]);
  return key(a) === key(b);
}
