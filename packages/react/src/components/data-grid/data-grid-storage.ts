import * as React from 'react';
import { resolveDataGridColumnOrder } from './data-grid-column-layout';
import { dataGridPins } from './data-grid-column-menu';
import type { DataGridColumn, DataGridPersistKey, DataGridProps, DataGridSort } from './data-grid-types';
import { normalizeDataGridView, type DataGridViewSettings } from './data-grid-view-settings';

/** The eight settings that may be written to the browser. */
interface StoredSettings extends DataGridViewSettings {
  pageSize: number;
  sortModel: DataGridSort[];
  /** Missing while the rows were never grouped. An empty list means the user took the groups away. */
  rowGrouping?: {columnIds: string[]};
}
type Defaults = Partial<DataGridViewSettings> & Pick<StoredSettings, 'pageSize' | 'sortModel'>;

const persistKeys: readonly DataGridPersistKey[] = ['columnWidths', 'columnOrder', 'hiddenColumnIds', 'pinnedColumns', 'density', 'pageSize', 'sortModel', 'rowGrouping'];
/** The settings that the grid changes itself. Only the app changes rowGrouping. */
const callbacks = {
  columnWidths: 'onColumnWidthsChange', columnOrder: 'onColumnOrderChange', hiddenColumnIds: 'onHiddenColumnIdsChange', pinnedColumns: 'onPinnedColumnsChange',
  density: 'onDensityChange', pageSize: 'onPageSizeChange', sortModel: 'onSortModelChange',
} as const;

const storageName = (storageKey: string) => `ids:data-grid:${storageKey}`;

function readSettings(storageKey: string): Record<string, unknown> | undefined {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(storageName(storageKey)) ?? 'null');
    return saved !== null && typeof saved === 'object' && !Array.isArray(saved) ? saved as Record<string, unknown> : undefined;
  } catch {
    // No browser, blocked storage or a broken record: the grid starts from its defaults.
    return undefined;
  }
}

function writeSettings(storageKey: string, settings: Partial<StoredSettings>, columnIds: string[]) {
  try {
    // Without columnOrder there is no list of known columns. Record each column's
    // state explicitly so an unpinned or visible column differs from a new one.
    const record = {...settings} as Record<string, unknown>;
    if (!settings.columnOrder) {
      const hidden = new Set(settings.hiddenColumnIds);
      if (settings.hiddenColumnIds)
        record.hiddenColumnIds = Object.fromEntries(columnIds.map(id => [id, hidden.has(id)]));
      if (settings.pinnedColumns)
        record.pinnedColumns = {...Object.fromEntries(columnIds.map(id => [id, null])), ...settings.pinnedColumns};
    }
    window.localStorage.setItem(storageName(storageKey), JSON.stringify(record));
  } catch {
    // Blocked or full storage: the settings still apply until the page closes.
  }
}

/**
 * storageKey로 자동 저장한 DataGrid 설정을 지웁니다. 다른 키의 설정은 그대로 둡니다. 열려 있는 표는 바뀌지
 * 않으므로 바로 초기화하려면 DataGrid의 key를 바꿔 다시 마운트하고, 앱에서 제어하는 값도 함께 되돌리세요.
 */
export function clearDataGridStorage(storageKey: string): void {
  if (!storageKey) return;
  try {
    window.localStorage.removeItem(storageName(storageKey));
  } catch {
    // Storage can be inaccessible even if the browser kept a previous record.
  }
}

/** Copies the criteria without anything else that an app or a broken record may carry. */
const sortModelOf = (value: unknown): DataGridSort[] | undefined => Array.isArray(value)
  ? value.flatMap(item => typeof item?.columnId === 'string' && (item.direction === 'asc' || item.direction === 'desc') ? [{columnId:item.columnId, direction:item.direction}] : [])
  : undefined;
const groupingOf = (value: unknown): StoredSettings['rowGrouping'] => {
  const columnIds = (value as {columnIds?: unknown} | null | undefined)?.columnIds;
  return Array.isArray(columnIds) ? {columnIds:[...new Set(columnIds.filter((id): id is string => typeof id === 'string'))]} : undefined;
};

/**
 * Every setting, from the saved ones that are valid and the defaults for the rest. IDs of columns that are gone
 * stay, as in the settings of a view: the grid ignores them and the column gets its place back when it returns.
 */
function completeSettings<T>(saved: Readonly<Record<string, unknown>>, columns: readonly DataGridColumn<T>[], defaults: Defaults): StoredSettings {
  const source = {...saved};
  if (!Array.isArray(source.columnOrder)) {
    const visibility = source.hiddenColumnIds;
    if (visibility && typeof visibility === 'object' && !Array.isArray(visibility)) {
      const hidden = new Set(defaults.hiddenColumnIds);
      for (const [id, value] of Object.entries(visibility)) {
        if (value === true) hidden.add(id);
        if (value === false) hidden.delete(id);
      }
      source.hiddenColumnIds = [...hidden];
    }
    const pins = source.pinnedColumns;
    if (pins && typeof pins === 'object' && !Array.isArray(pins))
      source.pinnedColumns = {...dataGridPins(columns), ...pins};
  }
  return {
    ...normalizeDataGridView(source, columns, defaults),
    pageSize: Number.isSafeInteger(saved.pageSize) && Number(saved.pageSize) > 0 ? Number(saved.pageSize) : defaults.pageSize,
    sortModel: sortModelOf(saved.sortModel) ?? defaults.sortModel,
    rowGrouping: groupingOf(saved.rowGrouping),
  };
}

const subscribe = () => () => {};

/**
 * Adds the saved settings to the props of a grid and saves them when one changes. What the app controls stays
 * with the app and is only written. Mounting writes nothing, so cleared settings stay cleared.
 *
 * Returns the props and the key of the grid. The key changes once, after a page from the server was hydrated with
 * the defaults it was rendered with: the grid starts over with the saved settings instead of reporting them.
 */
export function useDataGridStorage<T>(storageKey: string, props: DataGridProps<T>): [DataGridProps<T>, string] {
  const {columns, persist = persistKeys, server} = props;
  // false while hydrating, where the first render must match the page from the server.
  const ready = React.useSyncExternalStore(subscribe, () => true, () => false);
  // `values` is undefined until there is something to restore or to change. The grid then keeps its own defaults.
  const [{values, revision}, setState] = React.useState<{values?: Readonly<Record<string, unknown>>; revision: number}>(() => ({values:readSettings(storageKey), revision:0}));
  const [restoresLate] = React.useState(!ready && values !== undefined);
  const [defaults] = React.useState(() => ({
    columnWidths:{...props.defaultColumnWidths}, columnOrder:[...props.defaultColumnOrder ?? []], hiddenColumnIds:[...props.defaultHiddenColumnIds ?? []],
    density:props.defaultDensity, pageSize:props.defaultPageSize ?? 10, sortModel:sortModelOf(props.defaultSortModel ?? (props.defaultSort ? [props.defaultSort] : [])) ?? [],
  }));
  const settings = React.useMemo(() => completeSettings(values ?? {}, columns, defaults), [values, columns, defaults]);
  // The default order is passed as it was given, so restoring the default columns finds nothing to change.
  const columnOrder = React.useMemo(() => {
    const ids = columns.map(column => column.id);
    const initial = defaults.columnOrder.length ? resolveDataGridColumnOrder(ids, defaults.columnOrder) : ids;
    return initial.length === settings.columnOrder.length && initial.every((id, i) => id === settings.columnOrder[i])
      ? defaults.columnOrder : settings.columnOrder;
  }, [settings, columns, defaults]);

  // The criteria of a server request belong to the request.
  const keys = persistKeys.filter(key => persist.includes(key) && !(server && (key === 'sortModel' || key === 'pageSize')));
  /** What the app controls. With only the callback of the pins, it keeps them in its columns. */
  const controlled: {[K in DataGridPersistKey]?: unknown} = {
    columnWidths:props.columnWidths, columnOrder:props.columnOrder, hiddenColumnIds:props.hiddenColumnIds,
    pinnedColumns:props.pinnedColumns ?? (props.onPinnedColumnsChange && dataGridPins(columns)),
    density:props.density, pageSize:props.pageSize,
    sortModel:sortModelOf(props.sortModel ?? (props.sort === undefined ? undefined : props.sort ? [props.sort] : [])),
    rowGrouping:groupingOf(props.rowGrouping),
  };

  const change = (key: DataGridPersistKey, value: unknown) => setState(previous => ({
    // Complete, so a column that is new to the saved settings counts as known from here on.
    values:{...completeSettings(previous.values ?? {}, columns, defaults), [key]:value}, revision:previous.revision + 1,
  }));
  const pinsRequested = React.useRef(false);
  const shown = ready && values ? {...settings, columnOrder} : undefined;
  const next = {...props};
  for (const key of keys) {
    if (key === 'rowGrouping') { next.rowGrouping = props.rowGrouping ?? shown?.rowGrouping; continue; }
    const report = props[callbacks[key]] as ((value: unknown) => void) | undefined;
    if (controlled[key] === undefined) {
      Object.assign(next, {[key]:shown?.[key], [callbacks[key]]:(value: unknown) => { change(key, value); report?.(value); }});
    } else if (key === 'pinnedColumns') next.onPinnedColumnsChange = value => { pinsRequested.current = true; report?.(value); };
  }
  // The defaults of a hydrating page may not have the page that the saved settings have.
  if (!ready && restoresLate) next.onPageChange = undefined;

  const last = React.useRef<{revision: number; applied: string} | null>(null);
  React.useEffect(() => {
    // Pins in the columns also change when the columns do. They count as a setting once the user changed one.
    const applied = JSON.stringify(keys.map(key => key === 'pinnedColumns' && !props.pinnedColumns && !pinsRequested.current ? null : controlled[key]));
    const before = last.current;
    last.current = {revision, applied};
    if (!before || (before.revision === revision && before.applied === applied)) return;
    const current: Record<string, unknown> = {...settings};
    for (const key of persistKeys) if (controlled[key] !== undefined) current[key] = controlled[key];
    // Lists every column that exists now, which tells the ones added later apart.
    const ids = columns.map(column => column.id);
    if (props.columnOrder) current.columnOrder = resolveDataGridColumnOrder(ids, props.columnOrder);
    writeSettings(storageKey, Object.fromEntries(keys.map(key => [key, current[key]])), ids);
    // The groups stay when the app stops passing them, as they do after opening the grid again.
    if (controlled.rowGrouping && JSON.stringify(controlled.rowGrouping) !== JSON.stringify(settings.rowGrouping)) {
      setState(previous => ({...previous, values:{...previous.values, rowGrouping:controlled.rowGrouping}}));
    }
  });
  return [next, ready && restoresLate ? 'restored' : 'initial'];
}
