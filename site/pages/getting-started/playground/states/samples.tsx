import * as React from "react";
import {
  Button,
  Checkbox,
  Chip,
  DataGrid,
  DatePicker,
  DateRangePicker,
  FileUpload,
  FilterBar,
  IconButton,
  Link,
  MultiSelect,
  NumberField,
  Radio,
  RadioGroup,
  SearchSelect,
  Select,
  Switch,
  Tabs,
  TextArea,
  TextField,
  TreeGrid,
  type CheckboxProps,
  type DataGridColumn,
  type TreeGridColumn,
} from "@idenflu/idf-ui-react";
import { SettingsIcon } from "@idenflu/idf-ui-react/icons";
import type { PlaygroundValues } from "../../../../components/PropsPlayground";
import { buttonPlaygroundProps, type ButtonPlaygroundValues } from "../../../components/buttons/playground-demo";
import { chipPlaygroundProps, type ChipPlaygroundValues } from "../../../components/chips/playground-demo";
import type { DataGridPlaygroundValues } from "../../../components/data-grid/playground-demo";
import {
  datePickerPlaygroundProps,
  dateRangePickerPlaygroundProps,
  type DatePickerPlaygroundValues,
  type DateRangePickerPlaygroundValues,
} from "../../../components/date-picker/playground-demo";
import { fileUploadPlaygroundProps, type FileUploadPlaygroundValues } from "../../../components/file-upload/playground-demo";
import { iconButtonPlaygroundProps, type IconButtonPlaygroundValues } from "../../../components/icon-button/playground-demo";
import { linkPlaygroundProps, type LinkPlaygroundValues } from "../../../components/link/playground-demo";
import { numberFieldPlaygroundProps, type NumberFieldPlaygroundValues } from "../../../components/number-fields/playground-demo";
import {
  searchSelectPlaygroundProps,
  selectPlaygroundProps,
  type SearchSelectPlaygroundValues,
  type SelectPlaygroundValues,
} from "../../../components/select/playground-demo";
import { tabsPlaygroundProps, type TabsPlaygroundValues } from "../../../components/tabs/playground-demo";
import {
  textAreaPlaygroundProps,
  textFieldPlaygroundProps,
  type TextAreaPlaygroundValues,
  type TextFieldPlaygroundValues,
} from "../../../components/text-fields/playground-demo";
import { treeGridPlaygroundProps, type TreeGridPlaygroundValues } from "../../../components/tree-grid/playground-demo";

/** Rows of the comparison. live is the same component left to the reader. */
export const stateNames = {
  rest: "기본",
  hover: "호버",
  pressed: "누름",
  focus: "키보드 포커스",
  selected: "선택",
  selectedHover: "선택 후 호버",
  mixed: "일부 선택",
  error: "오류",
  readonly: "읽기 전용",
  disabled: "비활성",
  loading: "처리 중",
  live: "직접 조작",
} as const;
export type StateKey = keyof typeof stateNames;

/** States readers look for in any component. Those a component lacks are named instead of drawn. */
export const commonStates: readonly StateKey[] = ["hover", "pressed", "focus", "selected", "error", "readonly", "disabled", "loading"];

export type ComponentStates<V extends PlaygroundValues = PlaygroundValues> = {
  /** Controls whose choices can be the columns. The first is shown at first. */
  axes: readonly (keyof V & string)[];
  /** Values the rows set themselves, at rest. A choice made for them in the editor is not applied. */
  own: Partial<V>;
  states: readonly StateKey[];
  /** The part a pointer or the keyboard reaches, for one state or for all of them. */
  target: string | (Partial<Record<StateKey, string>> & { hover: string });
  /** Which part a state is shown on, when that is not the whole component. */
  notes?: Partial<Record<StateKey, string>>;
  /** Room a component that fills its area gets, in pixels. */
  width?: number;
  /** The component with the chosen props in a state. Only public props and attributes set it. */
  render: (values: V, state: StateKey) => React.ReactNode;
};

const flags: Partial<Record<StateKey, string>> = { error: "error", readonly: "readOnly", disabled: "disabled", loading: "loading" };
/** The editor's values in one row: its own states at rest, then the one the row shows. */
export function valuesInState<V extends PlaygroundValues>({ own }: Pick<ComponentStates<V>, "own">, values: V, state: StateKey): V {
  const flag = flags[state];
  return { ...values, ...own, ...(flag && flag in own ? { [flag]: true } : {}) };
}
export const targetOf = ({ target }: Pick<ComponentStates, "target">, state: StateKey) =>
  typeof target === "string" ? target : target[state] ?? target.hover;

const define = <V extends PlaygroundValues>(states: ComponentStates<V>) => states as unknown as ComponentStates;
const none = () => {};

const buttonStates: readonly StateKey[] = ["rest", "hover", "pressed", "focus", "selected", "disabled", "loading"];
const fieldStates: readonly StateKey[] = ["rest", "hover", "focus", "error", "readonly", "disabled"];
const regions = [{ value: "seoul", label: "서울" }, { value: "busan", label: "부산" }];

/** A Chip that toggles on its own in the live row and stays as asked in the others. */
function ToggleChip({ values, state }: { values: ChipPlaygroundValues; state: StateKey }) {
  const [pressed, setPressed] = React.useState(state === "selected");
  return <Chip {...chipPlaygroundProps(values)} aria-pressed={pressed} onClick={() => setPressed(!pressed)}>디자인</Chip>;
}

const savedAttachments = [{ id: "contract", name: "계약서.pdf", size: 482304 }];

const conditions = [{ id: "team", label: "담당 팀", value: "플랫폼팀" }, { id: "status", label: "상태", value: "진행 중" }];
function ConditionBar({ values, state }: { values: PlaygroundValues; state: StateKey }) {
  const [filters, setFilters] = React.useState(conditions);
  return (
    <FilterBar
      label="프로젝트 검색"
      {...(values.apply === "submit" && { onSubmit: () => setFilters(conditions) })}
      actions={values.apply === "submit" && <Button type="submit" loading={state === "loading"}>검색</Button>}
      filters={filters}
      filtersLabel="적용한 조건"
      onFilterRemove={(filter) => setFilters(filters.filter(({ id }) => id !== filter.id))}
      onFiltersClear={values.clear ? () => setFilters([]) : undefined}
    >
      <TextField label="프로젝트명" type="search" defaultValue="포털" />
    </FilterBar>
  );
}

type Row = { id: string; name: string; count: number };
const rows: Row[] = [{ id: "keyboard", name: "무선 키보드", count: 12 }, { id: "stand", name: "모니터 받침대", count: 5 }];
const rowColumns: DataGridColumn<Row>[] = [
  { id: "name", header: "상품", accessor: (row) => row.name, width: 140 },
  { id: "count", header: "수량", accessor: (row) => row.count, width: 80, align: "end" },
];

type Unit = { id: string; name: string; members: number; children?: Unit[] };
const units: Unit[] = [
  { id: "hq", name: "본사", members: 128, children: [{ id: "dev", name: "개발팀", members: 74 }] },
  { id: "audit", name: "감사실", members: 6 },
];
const unitColumns: TreeGridColumn<Unit>[] = [
  { id: "name", header: "조직", accessor: (row) => row.name, width: 150 },
  { id: "members", header: "인원", accessor: (row) => row.members, width: 80, align: "end" },
];

/** How each component of the playground is compared, by its label. The others show the editor's preview. */
export const componentStates: Readonly<Record<string, ComponentStates>> = {
  Button: define<ButtonPlaygroundValues>({
    axes: ["variant", "color", "size"],
    own: { disabled: false, loading: false },
    states: buttonStates,
    target: "button",
    notes: { selected: "켜고 끄는 버튼의 aria-pressed" },
    render: (values, state) => (
      <Button {...buttonPlaygroundProps(values)} aria-pressed={state === "selected" || undefined}>저장</Button>
    ),
  }),
  IconButton: define<IconButtonPlaygroundValues>({
    axes: ["variant", "color"],
    own: { disabled: false },
    states: buttonStates,
    target: "button",
    notes: { selected: "켜고 끄는 버튼의 aria-pressed" },
    render: (values, state) => (
      <IconButton label="환경설정 열기" {...iconButtonPlaygroundProps(values)} aria-pressed={state === "selected" || undefined} loading={state === "loading"}>
        <SettingsIcon />
      </IconButton>
    ),
  }),
  Link: define<LinkPlaygroundValues>({
    axes: ["color", "underline", "target"],
    own: {},
    states: ["rest", "hover", "focus"],
    target: "a",
    render: (values) => <Link href="#/components/link" {...linkPlaygroundProps(values)}>정산 기준</Link>,
  }),
  Chip: define<ChipPlaygroundValues>({
    axes: ["variant", "color", "size", "shape"],
    // Only a Chip that toggles has every state, so the comparison shows that one.
    own: { mode: "toggle", disabled: false },
    states: ["rest", "hover", "focus", "selected", "disabled"],
    target: "button",
    notes: { rest: "동작을 ‘선택’으로 둔 Chip" },
    render: (values, state) => <ToggleChip values={values} state={state} />,
  }),
  Checkbox: define<{ selection: string; size: CheckboxProps["size"] & string; disabled: boolean }>({
    axes: ["size"],
    own: { selection: "unchecked", disabled: false },
    states: ["rest", "hover", "focus", "selected", "mixed", "disabled"],
    target: "input",
    render: ({ size, disabled }, state) => (
      <Checkbox label="모든 문서 보관" size={size} disabled={disabled} defaultChecked={state === "selected"} {...(state === "mixed" && { indeterminate: true })} />
    ),
  }),
  Radio: define<{ selection: string; size: CheckboxProps["size"] & string; disabled: boolean }>({
    axes: ["size"],
    own: { selection: "none", disabled: false },
    states: ["rest", "hover", "focus", "selected", "disabled"],
    target: "input",
    render: ({ size, disabled }, state) => (
      <RadioGroup label="수령 방법" hideLabel size={size} disabled={disabled} defaultValue={state === "selected" ? "standard" : undefined}>
        <Radio label="일반 배송" value="standard" />
      </RadioGroup>
    ),
  }),
  Switch: define<{ checked: boolean; size: CheckboxProps["size"] & string; disabled: boolean }>({
    axes: ["size"],
    own: { checked: false, disabled: false },
    states: ["rest", "focus", "selected", "disabled"],
    target: "input",
    render: ({ size, disabled }, state) => <Switch label="자동 백업" size={size} disabled={disabled} defaultChecked={state === "selected"} />,
  }),
  TextField: define<TextFieldPlaygroundValues>({
    axes: ["variant", "size"],
    own: { readOnly: false, error: false },
    states: fieldStates,
    target: "input",
    width: 200,
    render: (values, state) => <TextField label="닉네임" {...textFieldPlaygroundProps(values)} disabled={state === "disabled"} defaultValue="민트" />,
  }),
  TextArea: define<TextAreaPlaygroundValues>({
    axes: ["variant", "size", "rows"],
    own: { readOnly: false, error: false },
    states: fieldStates,
    target: "textarea",
    width: 200,
    render: (values, state) => <TextArea label="자기소개" {...textAreaPlaygroundProps(values)} disabled={state === "disabled"} defaultValue="반갑습니다." />,
  }),
  NumberField: define<NumberFieldPlaygroundValues>({
    axes: ["variant", "size", "alignment"],
    own: { readOnly: false, disabled: false, error: false },
    states: ["rest", "hover", "pressed", "focus", "error", "readonly", "disabled"],
    target: { hover: "input", pressed: "button" },
    notes: { pressed: "증감 버튼" },
    width: 200,
    render: (values) => <NumberField label="신청 금액" {...numberFieldPlaygroundProps(values)} defaultValue="12500" />,
  }),
  Select: define<SelectPlaygroundValues>({
    axes: ["variant", "size"],
    own: { disabled: false },
    states: fieldStates,
    target: '[role="combobox"]',
    width: 200,
    render: (values, state) => (
      <Select label="근무 지역" {...selectPlaygroundProps(values)} options={regions} defaultValue="seoul"
        readOnly={state === "readonly"} error={state === "error" ? "근무 지역을 확인해 주세요." : undefined} />
    ),
  }),
  SearchSelect: define<SearchSelectPlaygroundValues>({
    axes: ["variant", "size"],
    own: { readOnly: false, disabled: false },
    states: fieldStates,
    target: "input",
    width: 200,
    render: (values, state) => (
      <SearchSelect label="근무 지역" {...searchSelectPlaygroundProps(values)} options={regions} defaultValue="seoul"
        error={state === "error" ? "근무 지역을 확인해 주세요." : undefined} />
    ),
  }),
  MultiSelect: define<SelectPlaygroundValues>({
    axes: ["variant", "size"],
    own: { disabled: false },
    states: fieldStates,
    target: '[role="combobox"]',
    width: 200,
    render: (values, state) => (
      <MultiSelect label="방문 지역" {...selectPlaygroundProps(values)} options={regions} defaultValue={["seoul"]}
        readOnly={state === "readonly"} error={state === "error" ? "방문 지역을 확인해 주세요." : undefined} />
    ),
  }),
  DatePicker: define<DatePickerPlaygroundValues>({
    axes: ["variant", "size"],
    own: { readOnly: false, disabled: false },
    states: fieldStates,
    target: "input",
    width: 200,
    render: (values, state) => (
      <DatePicker label="방문 예정일" {...datePickerPlaygroundProps(values)} defaultValue="2026-11-02"
        error={state === "error" ? "휴무일입니다. 다른 날짜를 골라 주세요." : undefined} />
    ),
  }),
  DateRangePicker: define<DateRangePickerPlaygroundValues>({
    axes: ["variant", "size", "rangeLayout"],
    own: { readOnly: false, disabled: false },
    states: fieldStates,
    target: "input",
    width: 300,
    render: (values, state) => (
      <DateRangePicker label="휴가 기간" {...dateRangePickerPlaygroundProps(values)} defaultValue={["2026-11-02", "2026-11-06"]}
        error={state === "error" ? "남은 휴가보다 깁니다." : undefined} />
    ),
  }),
  FileUpload: define<FileUploadPlaygroundValues>({
    axes: ["labelPosition", "attachments"],
    own: { disabled: false },
    states: ["rest", "hover", "focus", "error", "disabled"],
    target: "input",
    notes: { hover: "파일 선택 버튼", focus: "파일 선택 버튼" },
    width: 300,
    render: (values, state) => (
      <FileUpload label="첨부 파일" {...fileUploadPlaygroundProps(values)}
        attachments={values.attachments ? savedAttachments : undefined} onAttachmentRemove={none}
        error={state === "error" ? "계약서를 첨부해 주세요." : undefined} />
    ),
  }),
  FilterBar: define<PlaygroundValues>({
    axes: ["apply"],
    own: { result: "success", filters: true, fixed: false },
    states: ["rest", "hover", "focus", "loading"],
    target: "li button",
    notes: { hover: "조건 해제 버튼", focus: "조건 해제 버튼", loading: "검색 버튼으로 적용할 때" },
    width: 300,
    render: (values, state) => <ConditionBar values={values} state={state} />,
  }),
  Tabs: define<TabsPlaygroundValues>({
    axes: ["size", "orientation"],
    own: { count: "3", closable: false, disabledTab: false, menuItems: false },
    states: ["rest", "hover", "focus", "selectedHover", "disabled"],
    target: {
      hover: '[role="tab"][aria-selected="false"]',
      focus: '[role="tab"][aria-selected="true"]',
      selectedHover: '[role="tab"][aria-selected="true"]',
    },
    notes: { rest: "‘주문’이 선택한 탭", hover: "선택하지 않은 탭", focus: "선택한 탭", disabled: "‘재고’ 탭" },
    width: 240,
    render: (values, state) => (
      <Tabs
        label="업무 화면"
        {...tabsPlaygroundProps(values)}
        defaultValue="주문"
        items={["홈", "주문", "재고"].map((name) => ({ value: name, label: name, disabled: state === "disabled" && name === "재고", content: `${name} 화면` }))}
      />
    ),
  }),
  DataGrid: define<DataGridPlaygroundValues>({
    axes: ["showColumnDividers", "showSideBorders"],
    own: { pagination: false },
    states: ["rest", "hover", "focus", "selected", "selectedHover", "error", "disabled", "loading"],
    target: { hover: "tbody td", focus: "thead button" },
    notes: { hover: "첫 번째 행", focus: "정렬할 수 있는 열 제목", selected: "첫 번째 행", selectedHover: "첫 번째 행", error: "목록을 불러오지 못한 때", disabled: "선택할 수 없는 첫 번째 행" },
    width: 300,
    render: (values, state) => (
      <DataGrid
        label="최근 주문"
        rows={rows}
        columns={rowColumns}
        getRowId={(row) => row.id}
        selectable
        defaultSelectedRowIds={state === "selected" || state === "selectedHover" ? ["keyboard"] : []}
        isRowSelectable={(row) => state !== "disabled" || row.id !== "keyboard"}
        loading={state === "loading"}
        error={state === "error" ? "주문을 불러오지 못했습니다." : undefined}
        onRetry={none}
        searchable={false}
        showColumnVisibility={false}
        pagination={false}
        footer={null}
        showColumnDividers={values.showColumnDividers}
        showSideBorders={values.showSideBorders}
      />
    ),
  }),
  TreeGrid: define<TreeGridPlaygroundValues>({
    axes: ["size", "showColumnDividers"],
    own: { data: "tree", selectionMode: "multiple" },
    states: ["rest", "hover", "focus", "selected", "error", "disabled", "loading"],
    target: { hover: "tbody button", focus: 'tbody [tabindex="0"]' },
    notes: {
      hover: "펼침 버튼",
      focus: "셀",
      selected: "첫 번째 행",
      error: "하위 행을 불러오지 못한 때",
      disabled: "선택할 수 없는 첫 번째 행",
      loading: "하위 행을 불러오는 때",
    },
    width: 300,
    render: (values, state) => (
      <TreeGrid
        label="조직별 인원"
        {...treeGridPlaygroundProps(values)}
        columns={unitColumns}
        rows={units}
        getRowId={(row) => row.id}
        getChildRows={(row) => (state === "error" || state === "loading" ? undefined : row.children)}
        getChildRowsStatus={(row) => (row.children && (state === "error" || state === "loading") ? state : undefined)}
        onLoadChildRows={none}
        defaultExpanded={["hq"]}
        defaultSelectedRowIds={state === "selected" ? ["hq"] : []}
        isRowSelectable={(row) => state !== "disabled" || row.id !== "hq"}
      />
    ),
  }),
};

/** Components that cover the page, so several cannot be seen beside each other. */
export const separateComponents: Readonly<Record<string, string>> = {
  ConfirmDialog: "확인 창은 화면 전체를 가리며 한 번에 하나만 열려 나란히 비교할 수 없습니다.",
  Dialog: "대화상자는 화면 전체를 가리며 한 번에 하나만 열려 나란히 비교할 수 없습니다.",
  Drawer: "Drawer는 화면 가장자리를 가리며 한 번에 하나만 열려 나란히 비교할 수 없습니다.",
};
