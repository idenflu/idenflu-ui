# React 컴포넌트 참조

컴포넌트별 속성·기본값·이벤트·키보드 동작과 실행 예제는 [문서 사이트](https://idenflu.github.io/idenflu-ui/#/overview)의 컴포넌트 문서를 기준으로 합니다. 사이트의 API 표는 `npm run check:api`가 공개 타입 선언과 대조합니다. 이 문서는 컴포넌트별 문서 위치, 여러 컴포넌트에 공통인 API 규칙, `styles.css`의 색·단계 토큰 기본값을 정리합니다.

`data-theme="light"`와 `data-theme="dark"` 영역은 겹쳐 둘 수 있으며 가장 가까운 영역이 색을 정합니다([중첩 테마](../guides/consumer-guide.md#중첩-테마와-앱-스타일)). 0.24.0 이후 달라진 점은 [업그레이드 가이드](../migrations/upgrade-from-0.24.md)를 확인합니다.

설치·스타일 불러오기·테마·Provider 설정은 [Installation](https://idenflu.github.io/idenflu-ui/#/installation)을, 공개 CSS 변수와 적용 순서는 [Customization](https://idenflu.github.io/idenflu-ui/#/customization)을, `classNames`와 브랜드 색을 조정하는 방법은 [프로젝트 적용 가이드](../guides/consumer-guide.md#테마와-스타일-조정)를 확인합니다.

## 목차

- [컴포넌트 문서](#컴포넌트-문서)
- [공통 API 규칙](#공통-api-규칙)
  - [값과 이벤트](#값과-이벤트)
  - [속성 이름](#속성-이름)
  - [열림 상태](#열림-상태)
  - [팝업 위치](#팝업-위치)
  - [중첩 팝업](#중첩-팝업)
  - [필드 공통 속성](#필드-공통-속성)
  - [ref](#ref)
- [기본 색상과 경계](#기본-색상과-경계)
- [레이어·모션·그림자](#레이어모션그림자)

## 컴포넌트 문서

공개 컴포넌트와 해당 문서입니다. API 링크는 문서의 속성 표로 바로 이동합니다. 문서 경로와 섹션은 `npm run check`가 [문서 경로 목록](../../site/routes.json)과 페이지 소스에서 확인합니다.

| 범주 | 컴포넌트 | 문서 |
| --- | --- | --- |
| 글자 | `Heading`, `Text`, `Caption` | [Heading · Text · Caption](https://idenflu.github.io/idenflu-ui/#/components/typography) · [API](https://idenflu.github.io/idenflu-ui/#/components/typography?section=typography-api-title) |
| 버튼 | `Button`, `ButtonLink` | [Button](https://idenflu.github.io/idenflu-ui/#/components/buttons) · [API](https://idenflu.github.io/idenflu-ui/#/components/buttons?section=button-api-title) |
| 버튼 | `Link` | [Link](https://idenflu.github.io/idenflu-ui/#/components/link) · [API](https://idenflu.github.io/idenflu-ui/#/components/link?section=link-api-title) |
| 버튼 | `IconButton` | [IconButton](https://idenflu.github.io/idenflu-ui/#/components/icon-button) · [API](https://idenflu.github.io/idenflu-ui/#/components/icon-button?section=icon-button-api-title) |
| 버튼 | `ButtonGroup` | [ButtonGroup](https://idenflu.github.io/idenflu-ui/#/components/button-group) · [API](https://idenflu.github.io/idenflu-ui/#/components/button-group?section=button-group-api-title) |
| 버튼 | `SplitButton` | [SplitButton](https://idenflu.github.io/idenflu-ui/#/components/split-button) · [API](https://idenflu.github.io/idenflu-ui/#/components/split-button?section=split-button-api-title) |
| 입력 | `TextField`, `TextArea` | [TextField · TextArea](https://idenflu.github.io/idenflu-ui/#/components/text-fields) · [API](https://idenflu.github.io/idenflu-ui/#/components/text-fields?section=text-fields-api-title) |
| 입력 | `NumberField` | [NumberField](https://idenflu.github.io/idenflu-ui/#/components/number-fields) · [API](https://idenflu.github.io/idenflu-ui/#/components/number-fields?section=number-props-title) |
| 입력 | `ColorPicker` | [ColorPicker](https://idenflu.github.io/idenflu-ui/#/components/color-picker) · [API](https://idenflu.github.io/idenflu-ui/#/components/color-picker?section=color-picker-api-title) |
| 입력 | `DatePicker`, `DateRangePicker` | [DatePicker](https://idenflu.github.io/idenflu-ui/#/components/date-picker) · [API](https://idenflu.github.io/idenflu-ui/#/components/date-picker?section=date-props-title) |
| 입력 | `TimePicker` | [TimePicker](https://idenflu.github.io/idenflu-ui/#/components/time-picker) |
| 입력 | `DateTimePicker`, `DateTimeRangePicker` | [DateTimePicker](https://idenflu.github.io/idenflu-ui/#/components/datetime-picker) · [API](https://idenflu.github.io/idenflu-ui/#/components/datetime-picker?section=datetime-props-title) |
| 입력 | `Slider` | [Slider · Slides](https://idenflu.github.io/idenflu-ui/#/components/slider) · [API](https://idenflu.github.io/idenflu-ui/#/components/slider?section=slider-api-title) |
| 입력 | `FileUpload` | [FileUpload](https://idenflu.github.io/idenflu-ui/#/components/file-upload) · [API](https://idenflu.github.io/idenflu-ui/#/components/file-upload?section=file-upload-api-title) |
| 선택 | `FilterBar` | [FilterBar](https://idenflu.github.io/idenflu-ui/#/components/filter-bar) · [API](https://idenflu.github.io/idenflu-ui/#/components/filter-bar?section=filter-bar-api-title) |
| 선택 | `Select`, `SearchSelect`, `MultiSelect` | [Select](https://idenflu.github.io/idenflu-ui/#/components/select) · [API](https://idenflu.github.io/idenflu-ui/#/components/select?section=select-props-title) |
| 선택 | `TreeSelect` | [TreeSelect](https://idenflu.github.io/idenflu-ui/#/components/tree-select) · [API](https://idenflu.github.io/idenflu-ui/#/components/tree-select?section=tree-select-api-title) |
| 선택 | `Checkbox`, `Radio`, `Switch`, `CheckboxGroup`, `RadioGroup` | [Checkbox · Radio · Switch](https://idenflu.github.io/idenflu-ui/#/components/selection) · [API](https://idenflu.github.io/idenflu-ui/#/components/selection?section=selection-api-title) · [묶음 API](https://idenflu.github.io/idenflu-ui/#/components/selection?section=selection-group-api-title) |
| 선택 | `Segmented` | [Segmented](https://idenflu.github.io/idenflu-ui/#/components/segmented) · [API](https://idenflu.github.io/idenflu-ui/#/components/segmented?section=segmented-api-title) |
| 선택 | `Chip` | [Chip](https://idenflu.github.io/idenflu-ui/#/components/chips) · [API](https://idenflu.github.io/idenflu-ui/#/components/chips?section=chips-api-title) |
| 탐색과 정보 | `CommandPalette` | [CommandPalette](https://idenflu.github.io/idenflu-ui/#/components/command-palette) · [API](https://idenflu.github.io/idenflu-ui/#/components/command-palette?section=command-palette-api-title) |
| 탐색과 정보 | `Tabs` | [Tabs](https://idenflu.github.io/idenflu-ui/#/components/tabs) · [API](https://idenflu.github.io/idenflu-ui/#/components/tabs?section=tabs-api-title) |
| 탐색과 정보 | `Timeline`, `TimelineItem` | [Timeline](https://idenflu.github.io/idenflu-ui/#/components/timeline) · [API](https://idenflu.github.io/idenflu-ui/#/components/timeline?section=timeline-api-title) |
| 탐색과 정보 | `TreeGrid` | [TreeGrid](https://idenflu.github.io/idenflu-ui/#/components/tree-grid) · [API](https://idenflu.github.io/idenflu-ui/#/components/tree-grid?section=tree-grid-api-title) |
| 탐색과 정보 | `Tree` | [Tree](https://idenflu.github.io/idenflu-ui/#/components/tree) · [API](https://idenflu.github.io/idenflu-ui/#/components/tree?section=tree-api-title) |
| 탐색과 정보 | `Accordion`, `AccordionItem` | [Accordion](https://idenflu.github.io/idenflu-ui/#/components/accordion) · [API](https://idenflu.github.io/idenflu-ui/#/components/accordion?section=accordion-api-title) |
| 탐색과 정보 | `List`, `ListItem`, `SelectableList`, `SelectableListItem` | [List](https://idenflu.github.io/idenflu-ui/#/components/list) · [API](https://idenflu.github.io/idenflu-ui/#/components/list?section=list-api-title) |
| 탐색과 정보 | `DescriptionList`, `DescriptionListItem` | [DescriptionList](https://idenflu.github.io/idenflu-ui/#/components/description-list) · [API](https://idenflu.github.io/idenflu-ui/#/components/description-list?section=description-list-api-title) |
| 탐색과 정보 | `Table`과 하위 요소, `TableContainer`, `Pagination` | [Table · Pagination](https://idenflu.github.io/idenflu-ui/#/components/table) · [API](https://idenflu.github.io/idenflu-ui/#/components/table?section=table-api-title) |
| 탐색과 정보 | `DataGrid`, `DataGridCellEditor`, CSV·Excel 내보내기 함수 | [DataGrid](https://idenflu.github.io/idenflu-ui/#/components/data-grid) · [API](https://idenflu.github.io/idenflu-ui/#/components/data-grid?section=data-grid-props-title) |
| 탐색과 정보 | `Stepper` | [Stepper](https://idenflu.github.io/idenflu-ui/#/components/stepper) · [API](https://idenflu.github.io/idenflu-ui/#/components/stepper?section=stepper-api-title) |
| 탐색과 정보 | `Card`와 하위 요소 | [Card](https://idenflu.github.io/idenflu-ui/#/components/card) · [API](https://idenflu.github.io/idenflu-ui/#/components/card?section=card-api-title) |
| 탐색과 정보 | `Avatar` | [Avatar](https://idenflu.github.io/idenflu-ui/#/components/avatar) · [API](https://idenflu.github.io/idenflu-ui/#/components/avatar?section=avatar-api-title) |
| 탐색과 정보 | SVG 아이콘 | [Icons](https://idenflu.github.io/idenflu-ui/#/foundations/icons) · [아이콘 참조](icons.md) |
| 탐색과 정보 | `Divider` | [Divider](https://idenflu.github.io/idenflu-ui/#/components/divider) · [API](https://idenflu.github.io/idenflu-ui/#/components/divider?section=divider-api-title) |
| 탐색과 정보 | `CodeBlock`, `CodeBlockHighlightContext` | [CodeBlock](https://idenflu.github.io/idenflu-ui/#/components/code-block) · [API](https://idenflu.github.io/idenflu-ui/#/components/code-block?section=code-block-api-title) |
| 레이아웃 | `Splitter` | [Splitter](https://idenflu.github.io/idenflu-ui/#/components/splitter) · [API](https://idenflu.github.io/idenflu-ui/#/components/splitter?section=splitter-api-title) |
| 레이아웃 | `Box` | [Box](https://idenflu.github.io/idenflu-ui/#/components/box) · [API](https://idenflu.github.io/idenflu-ui/#/components/box?section=box-api-title) |
| 레이아웃 | `Grid` | [Grid](https://idenflu.github.io/idenflu-ui/#/components/grid) · [API](https://idenflu.github.io/idenflu-ui/#/components/grid?section=grid-api-title) |
| 피드백과 오버레이 | `Badge` | [Badge](https://idenflu.github.io/idenflu-ui/#/components/badge) · [API](https://idenflu.github.io/idenflu-ui/#/components/badge?section=badge-api-title) |
| 피드백과 오버레이 | `Alert`, `AlertTitle`, `AlertDescription` | [Alert](https://idenflu.github.io/idenflu-ui/#/components/alert) · [API](https://idenflu.github.io/idenflu-ui/#/components/alert?section=alert-api-title) |
| 피드백과 오버레이 | `Progress`, `CircleProgress`, `SegmentedProgress` | [Progress](https://idenflu.github.io/idenflu-ui/#/components/progress) · [API](https://idenflu.github.io/idenflu-ui/#/components/progress?section=progress-api-title) |
| 피드백과 오버레이 | `Spinner`, `RingSpinner`, `DualRingSpinner`, `DotsSpinner`, `BarsSpinner` | [Spinner](https://idenflu.github.io/idenflu-ui/#/components/spinner) · [API](https://idenflu.github.io/idenflu-ui/#/components/spinner?section=spinner-api-title) |
| 피드백과 오버레이 | `Skeleton` | [Skeleton](https://idenflu.github.io/idenflu-ui/#/components/skeleton) · [API](https://idenflu.github.io/idenflu-ui/#/components/skeleton?section=skeleton-api-title) |
| 피드백과 오버레이 | `Dialog`와 하위 요소, `ConfirmDialog` | [Dialog](https://idenflu.github.io/idenflu-ui/#/components/dialog) · [API](https://idenflu.github.io/idenflu-ui/#/components/dialog?section=dialog-api-title) |
| 피드백과 오버레이 | `Drawer`와 하위 요소 | [Drawer](https://idenflu.github.io/idenflu-ui/#/components/drawer) · [API](https://idenflu.github.io/idenflu-ui/#/components/drawer?section=drawer-api-title) |
| 피드백과 오버레이 | `ImageViewer` | [ImageViewer](https://idenflu.github.io/idenflu-ui/#/components/image-viewer) · [API](https://idenflu.github.io/idenflu-ui/#/components/image-viewer?section=image-viewer-api-title) |
| 피드백과 오버레이 | `Toast`, `ToastProvider`, `useToast` | [Toast](https://idenflu.github.io/idenflu-ui/#/components/toast) · [API](https://idenflu.github.io/idenflu-ui/#/components/toast?section=toast-api-title) |
| 피드백과 오버레이 | `Tooltip` | [Tooltip](https://idenflu.github.io/idenflu-ui/#/components/tooltip) · [API](https://idenflu.github.io/idenflu-ui/#/components/tooltip?section=tooltip-api-title) |
| 피드백과 오버레이 | `Popover` | [Popover](https://idenflu.github.io/idenflu-ui/#/components/popover) · [API](https://idenflu.github.io/idenflu-ui/#/components/popover?section=popover-api-title) |
| 피드백과 오버레이 | `DropdownMenu`, `DropdownMenuItem`, `DropdownMenuLink`, `DropdownMenuDivider` | [DropdownMenu](https://idenflu.github.io/idenflu-ui/#/components/dropdown-menu) · [API](https://idenflu.github.io/idenflu-ui/#/components/dropdown-menu?section=dropdown-menu-api-title) |
| 피드백과 오버레이 | `Slides`, `SlideTitle`, `SlideDescription` | [Slider · Slides](https://idenflu.github.io/idenflu-ui/#/components/slider) · [API](https://idenflu.github.io/idenflu-ui/#/components/slider?section=slider-api-title) |
| 데이터 상태 | `DataState`, `useDataState` | [데이터 상태](https://idenflu.github.io/idenflu-ui/#/patterns/data-states) · [API](https://idenflu.github.io/idenflu-ui/#/patterns/data-states?section=data-state-api-title) |
| 데이터 상태 | `EmptyState` | [EmptyState](https://idenflu.github.io/idenflu-ui/#/components/empty-state) · [API](https://idenflu.github.io/idenflu-ui/#/components/empty-state?section=empty-state-api-title) |
| 설정 | `LocaleProvider` | [DatePicker](https://idenflu.github.io/idenflu-ui/#/components/date-picker) · [API](https://idenflu.github.io/idenflu-ui/#/components/date-picker?section=date-locale-api-title) |

### 개발 중인 컴포넌트

아래 컴포넌트는 패키지에서 가져와 쓸 수 있지만 속성 이름과 기본 스타일이 바뀔 수 있습니다. 업데이트할 때 변경 이력을 확인하세요.

| 분류 | React 컴포넌트 | 문서 |
| --- | --- | --- |
| 데이터 시각화 | `BarChart`, `LineChart`, `ComboChart`, `Sparkline`, `ProportionBar`, `PieChart`, `WaterfallChart`, `GaugeChart`, `ChartMarker` | [Charts](https://idenflu.github.io/idenflu-ui/#/components/charts) · [API](https://idenflu.github.io/idenflu-ui/#/components/charts?section=charts-api-title) · [설계 결정](charts.md) |
| 업무 데이터 | `KanbanBoard` | [KanbanBoard](https://idenflu.github.io/idenflu-ui/#/components/kanban-board) · [API](https://idenflu.github.io/idenflu-ui/#/components/kanban-board?section=kanban-board-api-title) |
| 업무 데이터 | `GanttChart` | [GanttChart](https://idenflu.github.io/idenflu-ui/#/components/gantt-chart) · [API](https://idenflu.github.io/idenflu-ui/#/components/gantt-chart?section=gantt-chart-api-title) |
| 입력 | `TransferList` | [TransferList](https://idenflu.github.io/idenflu-ui/#/components/transfer-list) · [API](https://idenflu.github.io/idenflu-ui/#/components/transfer-list?section=transfer-list-api-title) |
| 입력 | `RichTextEditor` | [RichTextEditor](https://idenflu.github.io/idenflu-ui/#/components/rich-text-editor) · [API](https://idenflu.github.io/idenflu-ui/#/components/rich-text-editor?section=rich-text-editor-api-title) |

## 공통 API 규칙

여러 컴포넌트가 같은 이름의 속성을 같은 뜻으로 사용합니다. 컴포넌트별 지원 값과 기본값은 위 문서의 API 표를 확인합니다.

### 값과 이벤트

입력과 선택 컴포넌트는 React의 `value`/`onValueChange` 또는 `defaultValue`를 사용합니다. `value`가 `undefined`일 때만 비제어 방식으로 `defaultValue`를 사용하며, 제어형의 `null`은 빈 값입니다. `TextField` 등 네이티브 입력 래퍼는 일반적인 `onChange`를 사용합니다. 날짜와 숫자의 `onValueChange`는 값을 확정하거나 증감할 때 호출하며 숫자는 정밀도를 유지하는 문자열을 전달합니다. 확정한 값이 이전과 같으면 호출하지 않습니다. 숫자는 `1000.10`과 `1000.1`을 같은 값으로 봅니다. 날짜는 `YYYY-MM-DD`, 시간은 `HH:mm`, 일시는 `YYYY-MM-DDTHH:mm` 형식이며 시간대를 변환하지 않습니다.

`NumberField`의 증감 버튼을 길게 누르면 값이 한 단계씩 바뀌고 바뀔 때마다 `onValueChange`가 호출됩니다. 서버에 저장하는 작업은 입력을 마치거나 저장 버튼을 누를 때 실행하는 편이 좋습니다.

직접 입력하거나 붙여 넣은 글자는 확정할 때 위 형식으로 정리합니다. 날짜는 `20261224`, `2026.12.24`, `2026. 12. 24.`, `2026년 12월 24일`을, 시간은 `930`, `9`, `오후 3:30`, `3:30 PM`, `15시 30분`을 읽습니다. 숫자는 필드에 표시한 `unit`과 문자열 `prefix`·`suffix`를 함께 적어도 되며, 원화를 표시한 필드는 `25,000원`과 `₩25,000`을 읽습니다. 전각 숫자도 같은 값으로 봅니다. `value`, `min`, `max`에는 표준 형식만 사용하세요.

숫자·날짜·시간·일시 필드에 잘못된 값을 입력하면 `onValueChange`를 호출하지 않으므로 앱의 상태에는 화면과 다른 이전 값이 남습니다. 저장 버튼이 상태를 그대로 보내는 화면에서는 `onValidityChange`로 입력을 확정할 수 있는지 받아 저장을 막으세요. 입력하는 동안 바로 호출하며 두 번째 인자는 이유를 설명하는 문구입니다. 브라우저 검증을 끈 `noValidate` 폼은 잘못된 입력을 이전 값으로 바꾸지 않고 입력한 글자 그대로 제출합니다.

```tsx
const [amount, setAmount] = React.useState<string | null>("1000");
const [amountValid, setAmountValid] = React.useState(true);

<NumberField label="금액" value={amount} onValueChange={setAmount} onValidityChange={setAmountValid} />
<Button disabled={!amountValid} onClick={() => save({ amount })}>저장</Button>
```

`DataGrid`는 상태마다 같은 방식을 사용합니다. `query`, `filters`, `sortModel`, `selectedRowIds`, `page`, `pageSize`, `density`, `hiddenColumnIds`, `columnWidths`, `columnOrder`는 앱이 제어할 수 있습니다. `defaultQuery`처럼 앞에 `default`를 붙인 속성은 처음 값만 정하고, 변경은 `onQueryChange`처럼 `on…Change`로 받습니다. 숨긴 열과 열 너비를 저장하는 방법은 [열 설정 저장과 복원](https://idenflu.github.io/idenflu-ui/#/components/data-grid?section=data-grid-column-settings-title)을 참고하세요.

표에서 관련 열의 머리글은 `columnGroups`로 묶습니다. 본문에서 같은 값이 이어지는 행은 열의 `rowSpan`으로, 한 행 안에서 여러 열을 차지할 셀은 `colSpan`으로 합칩니다. 병합은 표시할 셀에만 적용하므로 CSV와 Excel에는 각 행의 값이 남습니다.

분류별 소계는 `rowGrouping`으로, 표 아래 집계는 `summaryRows`로 표시합니다. `stickySummary`를 켜면 스크롤해도 집계가 보입니다. 서버에서 한 페이지만 받은 경우 전체 합계는 서버에서 계산해 집계 행의 `values`로 전달하세요.

`columnMenu`로 열마다 정렬·필터·고정·숨김·너비 조정 중 필요한 작업을 제공합니다. 열이 많으면 `virtualizedColumns`로 화면 근처의 열만 그릴 수 있습니다. 행 가상화(`virtualized`)와 함께 써도 고정한 열과 편집 중인 열은 유지합니다.

마지막 [표 설정을 자동 저장](https://idenflu.github.io/idenflu-ui/#/components/data-grid?section=data-grid-storage)할 때는 사용자·화면·표마다 다른 `storageKey`를 지정합니다. 같은 브라우저에서 다시 열면 열 배치와 행 밀도, 페이지당 행 수, 정렬 순서, 그룹 기준을 복원합니다. `persist`로 저장할 항목을 좁힐 수 있습니다. 앱에서 지정한 값과 서버 조회 조건이 우선합니다. 검색어, 선택한 행, 편집 내용과 그룹을 접은 상태는 저장하지 않습니다.

[이름을 붙인 보기](https://idenflu.github.io/idenflu-ui/#/components/data-grid?section=data-grid-views)는 열 순서·표시·너비·고정과 행 밀도를 `DataGridViewSettings`로 묶습니다. 저장소의 값은 `normalizeDataGridView`로 정리하고, `pinDataGridColumns`로 고정 열을 적용합니다. 저장 후 달라진 점은 `isSameDataGridView`로 비교합니다. 앱은 사용자와 화면별로 보기를 구분하고, 현재 사용자가 볼 수 있는 열과 데이터만 전달하세요.

검색·정렬·페이지 이동을 서버에서 처리한다면 `server`에 전체 건수와 조회 조건, 변경 콜백을 묶어서 넘깁니다. `rows`에는 현재 페이지의 행만 전달합니다. 검색어를 바꾸면 새 검색어와 첫 페이지를 한 번에 요청합니다. 이전 요청이 늦게 끝났을 때 결과가 바뀌지 않도록 앱에서 최신 응답만 적용하세요. [서버 조회 예제](https://idenflu.github.io/idenflu-ui/#/components/data-grid?section=data-grid-server)에서 확인할 수 있습니다.

편집 가능한 열은 `editable`을 지정하고 `editor`로 텍스트·숫자·목록·날짜 또는 직접 만든 입력기를 선택합니다. 목록의 표시 이름과 저장할 값은 `editorOptions`로 연결합니다. 숫자의 쉼표·단위·입력 범위는 `numberOptions`로 정하고, 화면과 저장값의 단위가 다르면 `valueFormatter`와 `valueParser`를 함께 지정합니다. `valueSetter`를 지정하면 편집값을 반영한 새 행을 `nextRow`로 받습니다. 동기 편집에는 `onCellEdit`, 서버 저장에는 `onCellSave`를 씁니다. 둘 다 주면 `onCellSave`만 호출합니다. 성공하면 앱에서 해당 셀의 확정값을 `rows`에 반영한 뒤 Promise를 완료하세요. 실패하면 초안을 유지하고, 수정하거나 다시 저장할 수 있습니다. [저장 실패와 재시도 예제](https://idenflu.github.io/idenflu-ui/#/components/data-grid?section=data-grid-async-edit)에서 확인하세요.

`FilterBar`에서 조건을 적용한 후 결과만 넘길 때는 `DataGrid`의 `externalConditions`에 적용 여부와 초기화 함수를 전달합니다. `active`는 마지막으로 조회한 조건을 기준으로 정합니다. 조회 중과 실패 시 남아 있는 건수는 이전 결과로 표시하며, 재시도 후에는 사용자가 이미 옮긴 포커스를 유지합니다.

`TreeGrid`에서 [행 선택](https://idenflu.github.io/idenflu-ui/#/components/tree-grid?section=tree-grid-selection)은 행 ID를 따릅니다. 상위 행을 접어도 하위 행의 선택은 유지됩니다. 정렬은 같은 부모 아래에서만 적용합니다. [하위 행을 나중에 조회](https://idenflu.github.io/idenflu-ui/#/components/tree-grid?section=tree-grid-lazy)하려면 부모별 상태를 `getChildRowsStatus`로 알려 주고 `onLoadChildRows`에서 요청을 시작합니다.

`TreeGrid`의 `query`는 이미 불러온 행에서 일치하는 항목과 상위 경로를 표시합니다. 검색만으로 하위 행을 새로 요청하지 않습니다. `SearchSelect`와 `MultiSelect`의 서버 검색에서는 `hasMore`와 `onLoadMore`로 다음 결과를 받아 목록 뒤에 추가합니다. `virtualized`를 켜도 전체 선택은 불러온 검색 결과 전체를 기준으로 합니다.

`TreeGrid`에서 [첫 열과 머리글 고정](https://idenflu.github.io/idenflu-ui/#/components/tree-grid?section=tree-grid-sticky)은 각각 `stickyFirstColumn`과 `maxHeight`로 설정합니다. 첫 열과 나머지 열을 함께 볼 폭이 부족하면 첫 열 고정을 풉니다. `TreeSelect`에서 [상위 항목 선택](https://idenflu.github.io/idenflu-ui/#/components/tree-select?section=tree-select-selectable-parents)을 켜면 이름을 눌러 선택하고 화살표로 펼칩니다.

[저장된 첨부](https://idenflu.github.io/idenflu-ui/#/components/file-upload?section=file-upload-attachments)는 `FileUpload`의 `attachments`로 전달합니다. 삭제 요청은 `onAttachmentRemove`에서 ID로 처리합니다. `onFilesChange`와 폼의 파일 입력에는 새로 선택한 파일만 들어갑니다.

확인과 취소만 필요한 작업에는 [ConfirmDialog](https://idenflu.github.io/idenflu-ui/#/components/dialog?section=dialog-confirm)를 사용합니다. 삭제처럼 되돌리기 어려운 작업은 `destructive`로 지정해 취소 버튼에 먼저 포커스를 둡니다. `onConfirm`에서 요청을 시작할 때 `pending`을 켜고, 성공하면 창을 닫습니다. 실패하면 `pending`을 끄고 `error`로 이유를 전달합니다.

컴포넌트의 값 변경은 React 콜백으로 받고 여러 필드를 함께 보는 폼 검증은 앱에서 관리합니다. 이전 HTML 런타임과 DOM 이벤트 API는 제거했으며, 전환 방법은 [프로젝트 적용 가이드](../guides/consumer-guide.md#이전-html-구현에서-전환하기)를 참고하세요.

### 속성 이름

| 속성 | 뜻 | 사용하는 컴포넌트 |
| --- | --- | --- |
| `color` | 표시할 정보의 의미에 맞는 색 | `Button`, `ButtonLink`, `IconButton`, `Badge`, `Chip`, `Avatar`, `Progress`, `CircleProgress`, `SegmentedProgress`, `Spinner`와 형상별 스피너, `DropdownMenuItem`, `Link` |
| `severity` | 상태 메시지의 종류. `info`·`success`·`warning`·`danger` | `Alert`, `Toast`, `useToast`의 `show()` 옵션 |
| `variant` | 색과 별개인 외형. 값은 컴포넌트마다 다릅니다. | `Button`, `ButtonLink`, 필드, `Chip`, `Badge`, `Card`, `Alert`, `Toast`, `Dialog`, `Drawer`, `Divider`, `Spinner`, `Tree` |
| `shape` | 모서리 모양. `square`·`rounded`·`pill`·`circle` 중 컴포넌트가 지원하는 값만 받습니다. | `Avatar`, `Badge`, `Chip`, `Skeleton` |
| `size` | `sm`·`md`·`lg` 크기이며 기본값은 `md`입니다. `Dialog`·`Drawer`는 픽셀 숫자도 받습니다. | 버튼, 필드, 선택 컨트롤, `Table`, `Pagination`, `Tabs`, `Tree`, `DropdownMenu` 등 |
| `density` | `DataGrid`의 행 간격 `default`·`compact` | `DataGrid` |
| `placement` | 떠 있는 요소의 위치. [팝업 위치](#팝업-위치) | `Tooltip`, `Popover`, `DropdownMenu`, `IconButton`의 `tooltipPlacement` |
| `closable` · `closeLabel` · `onClose` | 닫기 버튼 표시 · 닫기 버튼 이름 · 닫기 처리기 | `Chip`, `Tabs`와 탭 항목, `Toast`, `useToast`의 `show()` 옵션 |
| `open` · `defaultOpen` · `onOpenChange` | 열림 상태. [열림 상태](#열림-상태) | `Dialog`, `Drawer`, `ImageViewer`, `Popover`, `DropdownMenu`, `Tooltip` |
| `motion` | 여닫기, 선택 전환, 차트의 첫 표시와 값 변경에 모션을 적용할지 여부. 기본값은 `true`이며, `false`이거나 동작 줄이기를 켜면 바로 바뀝니다. | `Dialog`, `ConfirmDialog`, `Drawer`, `ImageViewer`, `Segmented`, `BarChart`, `LineChart`, `ComboChart`, `PieChart`, `ProportionBar`, `Sparkline`, `WaterfallChart`, `GaugeChart` |
| `value` · `defaultValue` · `onValueChange` | 입력·선택 값. `Slides`는 `index`·`defaultIndex`·`onIndexChange`, `DataState`는 `query`·`defaultQuery`·`onQueryChange`로 같은 방식을 따릅니다. | 입력·선택 컴포넌트, `Tabs`, `Tree`, `Segmented`, `CheckboxGroup`, `RadioGroup`, `TransferList`, `RichTextEditor` |
| `onValidityChange` | 입력한 글자를 값으로 확정할 수 있는지 알리는 처리기. [값과 이벤트](#값과-이벤트) | `NumberField`, 날짜·시간·일시 필드 |
| `gap` · `rowGap` · `columnGap` | 숫자는 px, 문자열은 CSS 길이입니다. Grid는 space-01~space-20 이름도 받습니다. | `Box`, `Grid` |

`Box`와 `Grid`의 숫자 간격은 `--ids-space-unit`과 관계없이 고정됩니다. 여백 배율을 따라야 하는 간격은 `gap="var(--ids-space-06)"`처럼 여백 토큰을 문자열로 지정합니다. `Grid`의 기본 간격은 `var(--ids-space-06)`이며 기본 여백에서 24px입니다.

`<Grid container>`는 기본 12열이며 `<Grid size="full">`은 전체 행을 사용합니다. `columns`와 자식의 `size`는 같은 컨테이너의 콘텐츠 너비를 기준으로 합니다. [분기점 조정](https://idenflu.github.io/idenflu-ui/#/customization?section=customization-grid-title) · [이전 코드 전환](../migrations/grid.md)

### 탭 메뉴와 일괄 닫기

`Tabs`의 `menuItems`로 전체 탭 메뉴에 작업을 추가합니다. 실행하면 `onSelect`에 현재 선택한 탭의 값을 전달하고, 선택한 탭이 없으면 `null`을 전달합니다. `onCloseMany`를 지정하면 ‘다른 탭 닫기’와 ‘모두 닫기’가 추가되며, 닫을 탭의 값 목록과 종류(`others`·`all`)를 한 번 전달합니다. 고정 탭과 비활성 탭은 제외합니다. 미저장 내용 확인과 탭 제거는 앱에서 처리합니다. [메뉴에 작업 추가](https://idenflu.github.io/idenflu-ui/#/components/tabs?section=tabs-menu-items-title) · [여러 탭 한 번에 닫기](https://idenflu.github.io/idenflu-ui/#/components/tabs?section=tabs-close-many-title)

### 열림 상태

`Dialog`·`Drawer`·`Popover`·`DropdownMenu`·`Tooltip`은 열림 상태를 `open`·`defaultOpen`·`onOpenChange`로 다룹니다. `open`을 지정하면 앱이 상태를 제어하며, 컴포넌트는 Escape·바깥 클릭·트리거 조작 같은 열기·닫기 요청을 `onOpenChange`로 전달하고 표시는 `open`을 따릅니다. `open`을 생략하면 컴포넌트가 상태를 직접 관리하고 `defaultOpen`(기본값 `false`)으로 처음 상태를 정합니다. 이때도 상태가 바뀔 때마다 `onOpenChange`가 호출됩니다.

```tsx
// 앱이 제어합니다.
<Dialog open={open} onOpenChange={setOpen} aria-labelledby="settings-title">…</Dialog>
// 처음부터 열고 Escape·배경 클릭·method="dialog" 폼 제출로 스스로 닫습니다.
<Dialog defaultOpen onOpenChange={next => { if (!next) onDone(); }}>…</Dialog>
// 메뉴는 스스로 열고 닫으며, 열릴 때만 앱에 알립니다.
<DropdownMenu trigger={<Button>작업</Button>} onSelect={run} onOpenChange={next => { if (next) load(); }}>…</DropdownMenu>
```

### 팝업 위치

떠 있는 요소의 위치는 `placement` 하나로 지정합니다. 값은 공개 타입 `Placement`의 어휘(`top`·`bottom`·`left`·`right`, 그리고 각 방향 뒤에 붙는 `-start`·`-end`)를 쓰며, 각 컴포넌트는 지원하는 값만 받습니다. `-start`와 `-end`는 글의 방향을 따라 RTL에서 반대로 배치됩니다.

| 컴포넌트 | 지원 값 | 기본값 | 공간이 부족할 때 |
| --- | --- | --- | --- |
| `Tooltip`·`IconButton`(`tooltipPlacement`) | `'top' \| 'bottom' \| 'left' \| 'right'` | `'top'` | 반대쪽이 더 넓으면 반대쪽에 표시 |
| `Popover`, `DropdownMenu` | `'bottom-start' \| 'bottom' \| 'bottom-end'` | `'bottom-start'` | 아래 공간이 부족하고 위에 공간이 있으면 위로 표시. 위아래 모두 부족하면 더 넓은 쪽에 열고 안에서 스크롤 |

`Popover`와 `DropdownMenu`는 패널을 트리거 아래의 시작점·가운데·끝점에 맞추고, 화면의 가로 경계를 벗어나면 위치를 자동 보정합니다.

### 중첩 팝업

중첩된 `Dialog`·`Drawer`·`Popover`·`DropdownMenu`·`Select`·날짜 팝업에서는 Escape가 가장 위의 팝업부터 한 단계씩 닫고 해당 트리거로 포커스를 돌려줍니다. 표시 중인 `Tooltip`도 같은 순서를 따라 먼저 닫히며, 그 뒤의 Escape가 툴팁을 감싼 창을 닫습니다. 내부 입력이 Escape의 기본 동작을 취소하면 팝업과 툴팁은 유지됩니다.

`Dialog`와 `Drawer`는 `{target && <Dialog open>…</Dialog>}`처럼 조건부로 렌더링해도 닫을 때 열기 전 요소로 포커스를 돌려줍니다. `Popover`나 `DropdownMenu`에서 열었다면 그 팝업을 연 버튼으로 돌아갑니다. 원래 요소가 사라졌거나 앱이 포커스를 다른 곳으로 옮겼다면 그대로 둡니다.

### 폼에서 여는 창

`Dialog`와 `Drawer` 안의 폼은 창 밖의 폼과 따로 제출하고 초기화합니다. 창에서 일어난 `submit`과 `reset`은 `createPortal`로 옮긴 창에서도 바깥 요소의 `onSubmit`·`onReset`에 전달되지 않습니다.

자체 폼이 있는 창은 바깥 폼 밖에 둡니다. HTML은 폼 안의 폼을 허용하지 않아 React가 경고하고, 서버에서 렌더링한 화면에서는 안쪽 폼이 빠집니다.

```tsx
<form onSubmit={saveQuote}>
  <TextField label="견적명" name="title" />
  <Button onClick={() => setOpen(true)}>담당자 추가</Button>
  <Button type="submit">견적 저장</Button>
</form>
<Dialog open={open} onOpenChange={setOpen}>
  <DialogTitle>담당자 추가</DialogTitle>
  <form onSubmit={saveContact}>…</form>
</Dialog>
```

바깥 폼의 입력 일부를 창에 나눠 놓을 때는 창을 그 폼 안에 두고 자체 폼을 넣지 않습니다. 창 안의 입력도 바깥 폼의 값과 검사에 포함됩니다. 창 안의 `type="submit"` 버튼은 바깥 폼을 제출하며, 입력란의 Enter는 창 안에 그 버튼이 있을 때만 폼을 제출합니다. 창만 감싼 폼은 브라우저의 기본 제출을 따릅니다.

`SplitButton`에서 `type="submit"`은 기본 작업에만 적용합니다. 메뉴 항목은 `onSelect`에서 처리하고, 저장 중에는 `loading`을 켜 두 버튼을 함께 잠급니다.

`ColorPicker`는 확정한 색을 소문자 `#rrggbb`로 제출합니다. `alpha`를 켜면 마지막 두 자리에 불투명도를 넣은 `#rrggbbaa`를 사용합니다. 입력 중 Esc를 누르면 마지막 확정값으로 돌아갑니다.

`DateRangePicker`의 `isDateDisabled`에 해당하는 날은 시작일과 종료일로 쓸 수 없습니다. 휴일을 걸쳐 예약할 수 있는 경우에는 `allowDisabledDatesInRange`를 켜 중간 날짜에만 예외를 허용합니다.

### 필수 표시

`required`가 필수 여부를 정하고, `requiredMark`는 라벨 옆에 보이는 내용만 정합니다. `TextField`, `TextArea`, `NumberField`, `ColorPicker`, `Select`, `SearchSelect`, `MultiSelect`, `TreeSelect`, 날짜·시간 선택기, `FileUpload`, `CheckboxGroup`, `RadioGroup`에 같은 순서로 적용합니다.

1. 필드나 묶음의 `requiredMark`
2. `requiredMark`를 지정한 가장 가까운 `LocaleProvider`
3. 현재 언어의 `messages.field.required`(기본값 `필수`·`Required`)

```tsx
import { AsteriskSquareIcon } from '@idenflu/idf-ui-react/icons';

<LocaleProvider requiredMark="*">
  <TextField label="이름" required />
  <TextField label="이메일" required requiredMark="(필수)" />
  <DatePicker label="방문 날짜" required requiredMark={<AsteriskSquareIcon size={12} />} />
  <TextField label="주소" required requiredMark={false} />
</LocaleProvider>
```

- `undefined`는 다음 순서의 설정을 따릅니다. 중첩한 `LocaleProvider`에서 `requiredMark`를 생략하면 `locale`이나 `messages`를 바꿔도 상위 표시를 이어받습니다.
- `false`·`null`·빈 문자열은 표시와 여백을 없앱니다. 공통 설정이 있어도 해당 필드에서는 숨깁니다. 숫자 `0`은 그대로 표시합니다.
- 선택 필드와 `hideLabel`을 지정한 필드에는 표시가 나타나지 않습니다.
- 표시는 보조 기술에서 숨기므로 접근 가능한 이름에 들어가지 않습니다. 버튼이나 링크를 넣지 않습니다. `CheckboxGroup`은 표시와 관계없이 `field.required` 문구를 묶음의 설명으로 연결합니다.

별표를 쓰려고 번역 문구를 바꿨다면 `requiredMark`로 옮기고 `field.required`에는 의미가 분명한 번역을 둡니다. 그대로 두면 `CheckboxGroup`의 설명도 `*`로 읽힙니다.

```tsx
// 이전
<LocaleProvider messages={{ field: { required: "*" } }}>
// 변경
<LocaleProvider requiredMark="*">
```

### 필드 공통 속성

라벨이 있는 입력 컴포넌트는 같은 이름의 속성을 같은 요소에 적용합니다. 대상은 `TextField`, `TextArea`, `NumberField`, `ColorPicker`, `Select`, `SearchSelect`, `MultiSelect`, `DatePicker`, `DateRangePicker`, `TimePicker`, `DateTimePicker`, `DateTimeRangePicker`, `FileUpload`입니다. `labelPosition`은 `TreeSelect`, `CheckboxGroup`, `RadioGroup`, `RichTextEditor`에도 같은 배치로 적용합니다.

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | `ReactNode` | 필수 | 입력 이름입니다. `hideLabel`로 숨겨도 접근 가능한 이름으로 연결합니다. |
| `required` | `boolean` | `false` | 필수 여부를 정하고 라벨 옆에 필수 표시를 추가합니다. `label`에는 필드 이름만 전달합니다. |
| `requiredMark` | `ReactNode` | 공통 설정, 없으면 `field.required` 문구 | 필수 표시의 내용만 바꿉니다. 적용 순서는 [필수 표시](#필수-표시)를 확인합니다. |
| `hideLabel` | `boolean` | `false` | 라벨을 화면에서 숨기고 접근 가능한 이름으로 유지합니다. 숨긴 라벨에는 필수 표시를 그리지 않고, `labelPosition="left"`의 라벨 열도 없앱니다. |
| `labelPosition` | `'top' \| 'left'` | `'top'` | 라벨을 입력 위나 왼쪽에 둡니다. 왼쪽 라벨의 너비는 폼을 감싼 요소의 `--ids-field-label-width`(기본 `120px`)로 맞춥니다. 화면 너비가 600px 이하이거나 `hideLabel`을 지정하면 위쪽 배치를 사용합니다. |
| `error` | `ReactNode` | — | 필드 아래의 오류 문구입니다. 컨트롤을 `aria-invalid`로 표시하고 설명으로 연결합니다. `null`·`undefined`·`false`·빈 문자열은 오류가 없는 것으로 봅니다. 문구만 표시하며 폼 제출은 막지 않습니다. |
| `className` | `string` | — | 라벨·컨트롤·도움말·오류를 감싼 바깥 요소에 추가합니다. 모든 필드가 같은 요소에 적용합니다. |
| `classNames` | `FieldClassNames` · `SelectClassNames` | — | 내부 요소에 기본 클래스 뒤로 클래스를 추가합니다. 지원하지 않는 키는 TypeScript에서 오류입니다. |

숫자·날짜·시간 입력은 포커스가 빠질 때 값을 확정하고 형식·범위·필수 오류를 표시합니다. 마우스나 터치로 다른 곳을 눌러 포커스가 빠지면 값은 바로 전달하고 오류 문구는 손을 뗀 뒤 표시하므로, 필드 바로 아래의 버튼을 눌러도 클릭이 처리됩니다.

이 조건은 브라우저의 폼 검증(`setCustomValidity`)에도 연결합니다. 앱이 넘긴 `error`는 연결하지 않으므로 서버 오류를 표시한 상태에서도 다시 제출할 수 있습니다. 이전에는 `noValidate`가 없는 폼에서 외부 `error`가 제출을 막았습니다. 앱의 오류로 제출을 막으려면 `onSubmit`에서 확인합니다.

```tsx
<form onSubmit={event => {
  event.preventDefault();
  if (quantityError) return;
  save();
}}>
  <NumberField label="수량" name="quantity" error={quantityError} />
</form>
```

`hideLabel`은 제목이나 플레이스홀더로 입력 목적이 드러나는 검색·필터 툴바나 표의 행 선택에 사용합니다. `classNames`의 키는 그 요소를 그리는 속성 이름(`label`, `helperText`, `error`, `description`)이나 요소의 역할(`input`, `trigger`, `popup`, `option`)을 따릅니다.

| 컴포넌트 | 키 |
| --- | --- |
| `TextField`, `TextArea`, `NumberField`, 날짜·시간 입력, `FileUpload` | `label` · `input` · `helperText` · `error`. 범위 입력은 두 `input`에 모두 적용합니다. |
| `ColorPicker` | `label` · `input` · `popup` · `helperText` · `error` |
| `Select`, `SearchSelect`, `MultiSelect` | `label` · `trigger` · `popup` · `option` · `helperText` · `error`. 네이티브 입력이 없으므로 보이는 입력 상자를 `trigger`로 지정합니다. |
| `Checkbox`, `Radio`, `Switch` | `label` · `input` · `description` |
| `CheckboxGroup`, `RadioGroup` | `label` · `helperText` · `error`. `label`은 묶음 제목인 `legend`입니다. |
| `TransferList` | `label` · `list` · `item` · `helperText` · `error`. `label`은 묶음 제목인 `legend`입니다. |
| `RichTextEditor` | `label` · `toolbar` · `input` · `helperText` · `error`. `input`은 글을 쓰는 본문입니다. |
| `Slider` | `label` · `input` |

`Checkbox`·`Radio`·`Switch`도 `className`을 바깥 요소에 적용하고 `hideLabel`을 지원합니다. 필수 여부와 오류는 `CheckboxGroup`·`RadioGroup`의 `required`·`error`로 묶음 단위로 표시하므로 개별 `error`는 없습니다. 두 묶음은 `className`을 `fieldset`에 적용하고 `hideLabel`로 제목을 숨깁니다. `Slider`는 `label`을 지정하면 라벨과 입력을 감싼 필드 요소를 만들고 `className`을 그 바깥 요소에 적용합니다. `label`이 없으면 `input` 자체가 바깥 요소이므로 `className`도 `input`에 붙고, 이름은 `aria-label`이나 `aria-labelledby`로 붙입니다. 라벨 유무와 관계없이 입력에는 `classNames.input`, 라벨에는 `classNames.label`을 사용합니다. `Segmented`는 라벨과 문구가 없는 단일 컨트롤이므로 `className`을 그룹 루트에 적용하며 `classNames`·`hideLabel`은 없습니다. 항목을 같은 너비로 한 줄에 놓을 수 없으면 줄바꿈하므로, 좁은 영역에서는 높이가 늘어날 수 있습니다.

```tsx
<TextField label="이름" className="profile-name" classNames={{ input: 'profile-name-input' }} />
<DateRangePicker label="기간" hideLabel className="report-period" />
<Select label="팀" options={options} className="team-field" classNames={{ trigger: 'team-trigger' }} />
```

### 아이콘 버튼

아이콘만 있는 동작에는 `IconButton`을 사용합니다. `label`에 동작 이름을 적고 `tooltip`을 붙이면 같은 이름이 툴팁에 표시됩니다. 다른 안내가 필요하면 `tooltip="새 창에서 열기"`처럼 문구를 지정합니다.

```tsx
import { PlusIcon } from '@idenflu/idf-ui-react/icons';

<IconButton label="새 프로젝트" tooltip variant="soft" color="primary">
  <PlusIcon />
</IconButton>
```

아이콘 이름 목록과 타입은 `@idenflu/idf-ui-react/icons/names`에서, 실행 중 이름을 선택하는 `Icon`은 `@idenflu/idf-ui-react/icons/dynamic`에서 가져옵니다. 의미를 전달하는 아이콘에는 `label`을 지정하고 장식용은 생략합니다. 아이콘 버튼은 버튼의 `label`로 동작 이름을 지정합니다.

### 링크

문장, 표, 목록 안의 글자 링크는 `Link`, 다른 화면으로 이동하는 버튼은 `ButtonLink`, 메뉴 항목은 `DropdownMenuLink`를 사용합니다. `Link`는 주변의 글자 크기와 굵기를 따릅니다. `ButtonLink`와 `DropdownMenuLink`의 모양은 `Button`과 `DropdownMenuItem`과 같고 실제 `a` 요소이므로 새 탭에서 열기, 가운데 클릭, 주소 복사가 브라우저의 링크처럼 동작합니다. `Link`와 `ButtonLink`에는 `href` 또는 `render`가 필수입니다. 라우터의 링크 요소는 `render`에 넘기고 주소는 그 요소에 지정합니다.

```tsx
<ButtonLink href="/projects/new">새 프로젝트</ButtonLink>
<ButtonLink render={<RouterLink to="/projects/new" />}>새 프로젝트</ButtonLink>
<Text as="p">승인하기 전에 <Link href="/rules">정산 기준</Link>을 확인하세요.</Text>
<Link href="/guide" target="_blank">작성 안내</Link>
```

라우터의 링크도 이름이 `Link`이므로 `import { Link as RouterLink } from 'react-router'`처럼 다른 이름으로 가져옵니다. `Link`의 `target`이 `_blank`이면 아이콘을 표시하고 접근 가능한 이름에 새 탭 안내를 붙입니다.

`render`에 넘긴 요소는 `className`, 이벤트와 `ref`를 실제 `a`에 전달해야 합니다. 링크에는 `disabled`와 `loading`이 없으므로 이동할 수 없을 때는 `Button`이나 `DropdownMenuItem`의 `disabled`를 사용합니다.

### 속성 전달

모든 컴포넌트는 `id`와 `data-*`를 [`ref`](#ref)가 가리키는 요소에 전달합니다. 테스트 선택자나 앱의 측정 코드에서 같은 요소를 찾을 수 있습니다.

| 컴포넌트 | 전달하는 요소 |
| --- | --- |
| `TextField`, `TextArea`, `NumberField`, `ColorPicker`, `DatePicker`, `TimePicker`, `DateTimePicker`, `FileUpload`, `Checkbox`, `Radio`, `Switch`, `Slider`, `CommandPalette`, `DataGridCellEditor` | 실제 입력 |
| `DateRangePicker`, `DateTimeRangePicker` | 시작 입력. `id`는 두 입력에 `-start`와 `-end`를 붙여 전달합니다. |
| `Select`, `SearchSelect`, `MultiSelect`, `TreeSelect` | 목록을 여는 버튼이나 검색 입력 |
| `CheckboxGroup`, `RadioGroup`, `TransferList` | `fieldset` |
| `RichTextEditor` | 글을 쓰는 본문 `div` |
| `Popover`, `DropdownMenu`, `Tooltip` | 트리거를 감싼 바깥 요소 |
| 그 밖의 컴포넌트 | 바깥 요소 |

컴포넌트가 직접 관리하는 `data-size` 같은 속성은 바꿀 수 없습니다.

`onFocus`와 `onBlur`는 필드 전체를 기준으로 한 번씩 호출합니다. 숫자 증감 버튼, 달력, 선택 목록처럼 같은 필드에 속한 요소 사이를 이동할 때는 호출하지 않습니다. 폼 라이브러리에서는 `onBlur`로 방문한 필드를 기록합니다. `CheckboxGroup`, `Tabs`, `DataGrid`처럼 여러 요소를 묶은 컴포넌트에도 같은 기준을 적용합니다. 네이티브 입력 속성을 그대로 받는 `TextField`, `TextArea`, `Checkbox`, `Radio`, `Switch`, `Slider`, `FileUpload`의 이벤트는 실제 입력에서 발생합니다.

```tsx
<Select
  id="status"
  data-testid="status-filter"
  label="상태"
  options={options}
  onBlur={() => setTouched(true)}
/>
```

### ref

공개 컴포넌트는 `React.forwardRef`로 ref를 전달하므로 React 18과 19에서 같은 방식으로 사용합니다. 입력 컴포넌트의 ref는 포커스를 받는 실제 입력을, 그 밖의 컴포넌트는 렌더링한 바깥 요소를 가리킵니다.

| 컴포넌트 | ref가 가리키는 요소 |
| --- | --- |
| `TextField`, `NumberField`, `ColorPicker`, 날짜·시간 입력, `FileUpload`, `Slider`, `Checkbox`, `Radio`, `Switch` | 실제 `input`. 범위 입력은 시작 `input`입니다. |
| `TextArea` | `textarea` |
| `Select`·`MultiSelect` / `SearchSelect` | 트리거 `button` / 검색 `input` |
| `SplitButton` | 기본 작업 `button`. 추가 작업 메뉴는 별도 버튼으로 엽니다. |
| `Button`, `IconButton`, `DropdownMenuItem`, `SelectableListItem` | `button` |
| 개별 SVG 아이콘, 동적 `Icon` | `svg` (`SVGSVGElement`) |
| `Link`, `ButtonLink`, `DropdownMenuLink` | `a` |
| `Chip` | 읽기 전용 칩은 `span`, 선택형 칩은 본문 `button`, 삭제형(`closable`·`onClose`) 칩은 제거 버튼입니다. |
| `Dialog`, `ConfirmDialog`, `Drawer`, `ImageViewer` | `dialog` |
| `Tooltip` | 트리거를 감싼 `span` |
| `Popover`, `DropdownMenu` | 트리거와 팝업을 감싼 `div` |
| `DataGrid` / `DataGridCellEditor` | 그리드 루트 `div` / 편집 `input` |
| `Pagination` · `Stepper` · `List` · `ListItem` · `Card` | `nav` · `ol` · `ul` · `li` · `article` |
| `Slides`, `DataState` | 영역을 감싼 `section`. `SlideTitle`·`SlideDescription`은 제목·문단 요소입니다. |
| `Tree` / `Spinner`와 형상별 스피너 | 트리 루트 `div` / `status` 역할의 `span` |
| `CheckboxGroup`, `RadioGroup`, `TransferList` | 묶음 `fieldset` |
| `KanbanBoard`, `GanttChart` | 바깥 `div` |
| `RichTextEditor` | 글을 쓰는 본문 `div` |
| `BarChart`, `LineChart`, `ComboChart`, `ProportionBar`, `PieChart`, `WaterfallChart`, `GaugeChart` / `Sparkline` / `ChartMarker` | 차트를 감싼 `div` / `span` / `svg` |
| `Alert`, `Badge`, `BadgeAnchor`, `Avatar`, `Skeleton`, `Tabs`, `Segmented`, `Toast`, `CodeBlock`, `EmptyState`, `DescriptionList`, `CircleProgress`, `SegmentedProgress`, `SelectableList`과 각 하위 요소 | 렌더링한 바깥 요소 |

대상을 감싼 `Badge`의 ref는 대상과 표시를 감싼 `span`을 가리킵니다. 동작 속성이 없는 `Chip`은 `span`이므로 버튼 ref가 필요하면 `type="button"`을 명시합니다. 기존 텍스트 배지와 `BadgeAnchor` 사용자는 [Badge 알림 예제](https://idenflu.github.io/idenflu-ui/#/components/badge?section=badge-anchor-title)와 [Chip 상태 예제](https://idenflu.github.io/idenflu-ui/#/components/chips?section=chip-status-title)를 참고하세요.

`LocaleProvider`와 `ToastProvider`는 DOM 요소를 렌더링하지 않으므로 ref를 받지 않습니다. `ref.current?.focus()`로 폼의 첫 오류 항목에 포커스를 옮길 수 있습니다.

`Timeline`의 ref는 순서 목록(`ol`)을, `TreeGrid`의 ref는 스크롤 영역(`div`)을 가리킵니다.

## 기본 색상과 경계

텍스트·배경·일반 보더는 라이트·다크 모두 중립 회색을 사용합니다. 블루는 주요 동작·링크·선택·포커스·Info에 사용합니다.

### 화면 밀도와 브랜드

`@idenflu/idf-ui-react/theme`에서 `ScreenDensity` 타입, 설정값 `densityPresets`,
스타일 생성 함수 `createDensityCss()`를 가져옵니다. 생성한 CSS를 패키지와 브랜드
스타일 다음에 불러오고 원하는 영역에 `data-screen-density`를 지정합니다.

| 설정 | 컨트롤 기본 높이 | 간격 단위 |
| --- | --- | --- |
| `compact` | 32px | 0.1875rem |
| `default` | 36px | 0.25rem |
| `comfortable` | 40px | 0.3125rem |

설정을 생략하면 상위 영역을 따릅니다. 본문 크기와 라이트·다크 테마는 그대로입니다.
브랜드를 바꿔도 밀도를 유지하려면 브랜드 설정에서는 높이와 간격을 빼고 색을 지정하세요.
[브랜드와 밀도 조합 방법](../guides/brand-themes.md)과
[두 영역 비교 예제](https://idenflu.github.io/idenflu-ui/#/foundations/sizes?section=sizes-density)를 참고하세요.

### styles.css 기본값

`@idenflu/idf-ui-react/styles.css`만 불러온 앱에서 루트 요소가 계산하는 값입니다. Dark는 루트에 `data-theme="dark"`를 지정한 값이며, 같은 속성을 지정한 하위 영역도 이 값을 사용합니다. 공개 스타일의 색상 입력에서 생성하므로 색상을 바꾼 뒤 `npm run docs:tokens`로 갱신하며, `npm run check`가 최신 여부를 확인합니다. 캔버스나 차트 코드는 같은 값을 패키지의 `tokens.json`에서 읽습니다([캔버스와 차트에서 토큰 읽기](../guides/consumer-guide.md#캔버스와-차트에서-토큰-읽기)).

<!-- generated:style-colors:start -->
| 토큰 | Light | Dark | 용도 |
| --- | --- | --- | --- |
| `--ids-canvas` | `#FFFFFF` | `#141414` | 페이지 배경 |
| `--ids-surface-raised` | `#FFFFFF` | `#262626` | 카드·패널·입력 배경 |
| `--ids-surface` | `#F5F5F5` | `#1C1C1C` | 보조 영역 |
| `--ids-surface-hover` | `#E8E8E8` | `#363636` | 중립 영역 호버 |
| `--ids-surface-pressed` | `#DCDCDC` | `#424242` | 중립 영역 눌림 |
| `--ids-surface-selected` | `#E5EFFF` | `#203857` | 선택 항목 배경 |
| `--ids-surface-readonly` | `#F5F5F5` | `#1C1C1C` | 읽기 전용 필드 배경 |
| `--ids-surface-disabled` | `#E8E8E8` | `#353535` | 비활성 컨트롤 배경 |
| `--ids-surface-inverse` | `#4F4F4F` | `#B7B7B7` | 반전 영역 배경 |
| `--ids-text` | `#1C1C1C` | `#E8E8E8` | 본문·제목 |
| `--ids-text-secondary` | `#5D5D5D` | `#ABABAB` | 보조 문구 |
| `--ids-text-muted` | `#6B6B6B` | `#9F9F9F` | 부가 문구 |
| `--ids-text-readonly` | `#1C1C1C` | `#E8E8E8` | 읽기 전용 값 |
| `--ids-text-disabled` | `#888888` | `#888888` | 비활성 문구 |
| `--ids-text-danger` | `#C1332F` | `#FF8585` | 오류·위험 문구 |
| `--ids-text-on-color` | `#FFFFFF` | `#1D1D1D` | 채움색·반전 영역 위의 문구 |
| `--ids-border` | `#CFCFCF` | `#404040` | 카드·패널의 구조 경계 |
| `--ids-border-subtle` | `#DCDCDC` | `#383838` | 약한 경계 |
| `--ids-border-disabled` | `#E8E8E8` | `#353535` | 비활성 컨트롤 경계 |
| `--ids-control-border` | `#B7B7B7` | `#6B6B6B` | 슬라이더 트랙·달력의 오늘 표시 등 컨트롤 경계 |
| `--ids-control-border-hover` | `#939393` | `#939393` | 컨트롤 경계 호버 |
| `--ids-primary` | `#1062D3` | `#76AFFF` | 링크·선택·라이트 주요 버튼 배경 |
| `--ids-focus` | `#1062D3` | `#76AFFF` | 키보드 포커스 |
<!-- generated:style-colors:end -->

`--ids-border`는 카드·패널의 구조 경계, `--ids-border-subtle`은 약한 경계입니다. 슬라이더 트랙과 달력의 오늘 표시는 더 선명한 `--ids-control-border`를 사용하며 구조선과 독립적으로 조정합니다. 입력창과 secondary 외곽선 버튼의 테두리는 바깥 배경과 3:1 이상 대비되도록 테마와 배경에 따라 따로 정합니다. secondary 외곽선 버튼은 호버해도 기본 테두리를 유지합니다. 앱은 입력창을 `--ids-field-border`·`--ids-field-border-hover`로, 버튼을 `--ids-button-border`로 각각 바꾸며 포커스·오류 표시는 유지합니다(기본값은 [Text fields의 스타일](https://idenflu.github.io/idenflu-ui/#/components/text-fields?section=text-fields-styles-title), [Button의 스타일](https://idenflu.github.io/idenflu-ui/#/components/buttons?section=button-styles-title)). 주요 버튼은 라이트에서 `--ids-primary`로, 다크에서 `#1F6FEB`로 채웁니다. 다크 버튼의 기본 글자는 흰색이며 배경과의 대비는 4.63:1입니다. 반전 영역은 `--ids-surface-inverse` 배경에 `--ids-text-on-color` 글자를 함께 사용합니다. 라이트에서는 캔버스와 기본 카드가 흰색을 공유하고, 다크에서는 배경 명도 차이로 영역을 구분합니다. 다크에서 바탕은 `#141414`, 패널은 `#1C1C1C`, 그 위의 카드는 `#262626`입니다.

키보드 포커스는 `--ids-focus`로 표시합니다. `styles.css`는 라이트에서 Blue 500(`#1062D3`)을, 다크에서는 어두운 입력 배경과 3:1 이상 대비되도록 Brand 300(`#76AFFF`)을 사용합니다. 채움색이 포커스 링과 같을 수 있는 `Button`, 선택된 `Chip`, 달력의 선택일은 링 안쪽에 `--ids-canvas` 색의 1px 선을 두어 링과 채움을 구분합니다. 오류 상태의 입력은 포커스 중에도 `--ids-border-danger`로 표시합니다.

### 공개 색 토큰

앱이 읽거나 재정의할 수 있는 의미 색 토큰 전체입니다. 컴포넌트는 이 토큰과 원시 팔레트(`--ids-color-*`)만 읽습니다. 이름과 분류는 `colors.css`에서 확인해 생성하므로 토큰을 추가·제거하면 `npm run docs:tokens`로 갱신해야 `npm run check`를 통과합니다.

<!-- generated:color-roles:start -->
| 분류 | 토큰 |
| --- | --- |
| 배경·표면 | `--ids-canvas` · `--ids-surface` · `--ids-surface-raised` · `--ids-surface-hover` · `--ids-surface-pressed` · `--ids-surface-selected` · `--ids-surface-selected-hover` · `--ids-surface-readonly` · `--ids-surface-disabled` · `--ids-surface-inverse` · `--ids-overlay-backdrop` |
| 글자 | `--ids-text` · `--ids-text-secondary` · `--ids-text-muted` · `--ids-text-readonly` · `--ids-text-disabled` · `--ids-text-accent` · `--ids-text-danger` · `--ids-text-on-color` |
| 경계 | `--ids-border` · `--ids-border-strong` · `--ids-border-hover` · `--ids-border-subtle` · `--ids-border-accent` · `--ids-border-danger` · `--ids-border-disabled` · `--ids-border-dark` |
| 컨트롤 | `--ids-control-border` · `--ids-control-border-hover` · `--ids-control-bg-hover` · `--ids-control-bg-pressed` |
| 포커스 | `--ids-focus` · `--ids-focus-on-danger` |
| 주요 동작 | `--ids-primary` · `--ids-primary-hover` · `--ids-primary-pressed` · `--ids-primary-light` · `--ids-primary-lighter` · `--ids-primary-lightest` |
| 보조 동작 | `--ids-secondary` · `--ids-secondary-hover` · `--ids-secondary-pressed` · `--ids-secondary-darkest` |
| 정보 | `--ids-info` · `--ids-info-light` · `--ids-info-lighter` · `--ids-info-lightest` · `--ids-info-dark` |
| 성공 | `--ids-success` · `--ids-success-graphic` · `--ids-success-light` · `--ids-success-lighter` · `--ids-success-lightest` · `--ids-success-dark` |
| 경고 | `--ids-warning` · `--ids-warning-graphic` · `--ids-warning-light` · `--ids-warning-lighter` · `--ids-warning-lightest` · `--ids-warning-dark` |
| 위험 | `--ids-danger` · `--ids-danger-graphic` · `--ids-danger-light` · `--ids-danger-lighter` · `--ids-danger-lightest` · `--ids-danger-dark` · `--ids-danger-hover` · `--ids-danger-pressed` |
<!-- generated:color-roles:end -->

- Green·Amber는 OKLCH 채도를 최대 0.135·0.13으로 Blue·Red(0.18~0.19)보다 낮춰, 완료와 주의를 초록과 주황으로 구분하면서 주요 동작보다 눈에 띄지 않게 합니다. 라이트의 상태 글자 `--ids-success`·`--ids-warning`은 흰 배경에서 5.39:1·6.59:1, 같은 상태의 `-lightest` 배경에서 4.71:1·5.64:1입니다.
- 다크의 기본 Alert는 넓은 영역의 색을 줄이도록 `-lightest`를 `--ids-canvas`와 70:30으로 섞은 배경을 씁니다. Badge와 선택 메뉴는 `-lightest`를 그대로 쓰고, 라이트 Alert와 배경이 없는 외곽선형 Alert는 바뀌지 않습니다.
- 다크 테마의 `-light`·`-lighter`·`-lightest`도 라이트와 같이 기본색에서 캔버스 쪽으로 한 단계씩 가까워집니다. 다크 `--ids-primary-hover`·`--ids-primary-pressed`는 채움색을 밝게 섞어 캔버스에서 멀어지며, 루트의 `--ids-primary`를 바꾸면 함께 바뀝니다. 다크의 채움 버튼은 별도로 `--ids-primary-control`, `--ids-primary-control-hover`, `--ids-primary-control-pressed`와 `--ids-text-on-primary`를 읽습니다.
- 브랜드 단계 `--ids-color-brand-100`~`--ids-color-brand-900`은 기본적으로 같은 번호의 Blue 단계를 따릅니다. 다크 테마는 카드 위에서도 선택이 잘 보이도록 300은 `#76AFFF`, 800은 `#264268`, 900은 `#203857`를 사용합니다. 라이트의 Chip 테두리는 350단계(Blue 300)를 씁니다. 선택한 행의 보조 글자는 Neutral 300(`#B7B7B7`)으로 밝게 표시합니다. `--ids-primary` 계열, `--ids-focus`, `--ids-surface-selected`·`--ids-surface-selected-hover`가 이 단계를 읽고 Info는 기본 파랑(라이트 `#1062D3`, 다크 `#76AFFF`)을 독립적으로 유지합니다. 진행 상태를 나타내는 Chip `info`와 진행 표시의 기본 색은 Info를, `color="primary"`는 브랜드 단계를 따릅니다. 브랜드 색을 바꾸는 방법은 [브랜드 색](../guides/consumer-guide.md#브랜드-색)에, 역할 구분은 [진행 상태와 브랜드 강조](../guides/consumer-guide.md#진행-상태와-브랜드-강조)에 있습니다.
- 0.18.0에서 중복이거나 한 테마에만 있던 토큰을 제거했습니다. 앱 CSS는 아래처럼 바꿉니다.

| 제거한 토큰 | 대체 토큰 |
| --- | --- |
| `--disabled` | `--ids-surface-disabled` |
| `--divider` | `--ids-border-subtle` |
| `--selected-surface` | `--ids-surface-selected` |
| `--canvas-inverse` · `--inverse-canvas` | `--ids-surface-inverse` |
| `--text-inverse` | `--ids-text-on-color` |
| `--surface-subtle` | `--ids-surface` |
| `--border-inverse` · `--secondary-light` | 없음. 컴포넌트가 읽지 않던 값이므로 필요하면 앱 CSS에 정의합니다. |

## 레이어·모션·그림자

`styles.css`가 문서 루트에 제공하는 쌓임 순서, 전환 시간과 곡선, 그림자 단계입니다. 공개 스타일 입력에서 생성하므로 값을 바꾼 뒤 `npm run docs:tokens`로 갱신합니다. 앱은 같은 이름의 변수를 `:root`나 `[data-theme="dark"]`에 지정해 바꿉니다.

<!-- generated:style-scales:start -->
| 토큰 | Light | Dark | 용도 |
| --- | --- | --- | --- |
| `--ids-z-focus` | `1` | `1` | 겹친 이웃 위의 포커스 표시 |
| `--ids-z-sticky` | `100` | `100` | 앱의 고정 헤더·툴바 |
| `--ids-z-dropdown` | `1000` | `1000` | Select·DropdownMenu·날짜 팝업 |
| `--ids-z-popover` | `1000` | `1000` | Popover |
| `--ids-z-dialog` | `1100` | `1100` | 모달이 아닌 Dialog·Drawer |
| `--ids-z-toast` | `1200` | `1200` | Toast |
| `--ids-z-tooltip` | `1300` | `1300` | Tooltip |
| `--ids-motion-fast` | `120ms` | `120ms` | 호버·포커스·선택 상태 전환, Dialog·Drawer 닫기, 스파크라인 전환 |
| `--ids-motion-normal` | `240ms` | `240ms` | Dialog·Drawer 열기, 진행률과 차트 값 변화 |
| `--ids-motion-slow` | `320ms` | `320ms` | 넓은 영역의 이동, 차트 첫 표시 |
| `--ids-motion-easing` | `ease-in-out` | `ease-in-out` | 상태 전환 곡선 |
| `--ids-motion-easing-out` | `ease-out` | `ease-out` | 열기·닫기·값 변화 곡선 |
| `--ids-shadow-popup` | `0 4px 16px rgb(0 0 0 / 10%)` | `0 4px 16px rgb(0 0 0 / 32%)` | Select·Popover·DropdownMenu·날짜 팝업 |
| `--ids-shadow-toast` | `0 4px 16px rgb(0 0 0 / 16%)` | `0 4px 16px rgb(0 0 0 / 40%)` | Toast |
| `--ids-shadow-dialog` | `0 16px 48px rgb(20 20 20 / 12%)` | `0 16px 48px rgb(0 0 0 / 40%)` | Dialog·Drawer |
<!-- generated:style-scales:end -->

모달 `Dialog`·`Drawer`와 `Popover`·`DropdownMenu`·`Select`·`Tooltip`·날짜·시간 팝업은 브라우저가 지원하면 최상위 레이어(top layer)에 표시되어 앱의 z-index와 관계없이 위에 놓입니다. `ToastProvider`의 알림은 이 패키지의 모달이 열려 있는 동안 가장 위의 모달 안으로 옮겨져 패널 위에 표시됩니다. 앱이 직접 연 `<dialog>`나 다른 라이브러리의 모달에서는 옮기지 않으므로 그 안에 `ToastProvider`를 둡니다. z-index 단계는 `Toast`, 모달이 아닌 `Dialog`·`Drawer`와 Popover API를 지원하지 않는 브라우저의 팝업 순서를 정합니다. 앱의 고정 헤더·툴바에 `--ids-z-sticky`를 사용하면 패키지 팝업과 `Toast` 아래에 놓입니다. 다크 테마의 그림자는 어두운 배경에서도 떠 있는 표면을 구분하도록 더 짙습니다. 움직임 줄이기 설정에서는 `Dialog`·`Drawer` 등장, 진행률 변화와 차트 전환을 모션 없이 바로 표시합니다.

