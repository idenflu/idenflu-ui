import {readFile, writeFile} from 'node:fs/promises';
import {dirname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {packageRequire,packageRoot,publicTypePaths,repositoryRoot,siteRoot} from './runtime.mjs';

const ts=packageRequire('typescript');
export const apiMetadataPath = resolve(siteRoot, 'public-api.generated.json');
export const apiDocumentFiles = [
  'buttons/api-reference.tsx',
  'select/api-reference.tsx',
  'number-fields/api-reference.tsx',
  'color-picker/api-reference.tsx',
  'date-picker/api-reference.tsx',
  'timeline/api-reference.tsx',
  'time-picker/page.tsx',
  'datetime-picker/api-reference.tsx',
  'data-grid/api-reference.tsx',
  'accordion/api-reference.tsx',
  'description-list/api-reference.tsx',
  'alert/api-reference.tsx',
  'avatar/api-reference.tsx',
  'badge/api-reference.tsx',
  'box/api-reference.tsx',
  'split-button/api-reference.tsx',
  'button-group/api-reference.tsx',
  'card/api-reference.tsx',
  'charts/api-reference.tsx',
  'chips/api-reference.tsx',
  'code-block/api-reference.tsx',
  'command-palette/api-reference.tsx',
  'splitter/api-reference.tsx',
  'dialog/api-reference.tsx',
  'divider/api-reference.tsx',
  'drawer/api-reference.tsx',
  'dropdown-menu/api-reference.tsx',
  'empty-state/api-reference.tsx',
  'file-upload/api-reference.tsx',
  'grid/api-reference.tsx',
  'image-viewer/api-reference.tsx',
  'kanban-board/api-reference.tsx',
  'gantt-chart/api-reference.tsx',
  'transfer-list/api-reference.tsx',
  'rich-text-editor/api-reference.tsx',
  'link/api-reference.tsx',
  'list/api-reference.tsx',
  'popover/api-reference.tsx',
  'progress/api-reference.tsx',
  'segmented/api-reference.tsx',
  'selection/api-reference.tsx',
  'skeleton/api-reference.tsx',
  'slider/api-reference.tsx',
  'spinner/api-reference.tsx',
  'stepper/api-reference.tsx',
  'table/api-reference.tsx',
  'tabs/api-reference.tsx',
  'text-fields/api-reference.tsx',
  'toast/api-reference.tsx',
  'tooltip/api-reference.tsx',
  'tree/api-reference.tsx',
  'tree-grid/api-reference.tsx',
  'tree-select/api-reference.tsx',
  'typography/api-reference.tsx',
  'filter-bar/api-reference.tsx',
  '../patterns/data-states/api-reference.tsx',
].map(file => resolve(siteRoot, 'pages/components', file));

// ComponentProps includes the public ref as well as the exported Props interface.
// Generic aliases keep T visible in the grid reference instead of replacing it with unknown.
const contracts = {
  Button: "Pick<ComponentProps<typeof UI.Button>, 'variant' | 'color' | 'size' | 'fullWidth' | 'iconOnly' | 'loading' | 'children' | 'type' | 'disabled' | 'aria-pressed' | 'aria-label' | 'onClick' | 'ref'>",
  Select: 'ComponentProps<typeof UI.Select>',
  SearchSelect: 'ComponentProps<typeof UI.SearchSelect>',
  MultiSelect: 'ComponentProps<typeof UI.MultiSelect>',
  SelectOption: 'UI.SelectOption',
  TreeSelect: 'ComponentProps<typeof UI.TreeSelect>',
  TreeSelectNode: 'UI.TreeSelectNode',
  CommandPalette: 'ComponentProps<typeof UI.CommandPalette>',
  CommandPaletteItem: 'UI.CommandPaletteItem',
  Splitter: 'ComponentProps<typeof UI.Splitter>',
  FilterBar: 'ComponentProps<typeof UI.FilterBar>',
  FilterBarFilter: 'UI.FilterBarFilter',
  NumberField: 'ComponentProps<typeof UI.NumberField>',
  DatePicker: 'ComponentProps<typeof UI.DatePicker>',
  DateRangePicker: 'ComponentProps<typeof UI.DateRangePicker>',
  LocaleProvider: 'ComponentProps<typeof UI.LocaleProvider>',
  TimePicker: 'ComponentProps<typeof UI.TimePicker>',
  DateTimePicker: 'ComponentProps<typeof UI.DateTimePicker>',
  DateTimeRangePicker: 'ComponentProps<typeof UI.DateTimeRangePicker>',
  'DataGrid<T>': 'UI.DataGridProps<T>',
  'DataGridColumn<T>': 'UI.DataGridColumn<T>',
  DataGridNumberOptions: 'UI.DataGridNumberOptions',
  DataGridEditorOption: 'UI.DataGridEditorOption',
  DataGridEditorProps: 'UI.DataGridEditorProps',
  DataGridCellSaveResult: 'UI.DataGridCellSaveResult',
  DataGridExternalConditions: 'UI.DataGridExternalConditions',
  DataGridServerOptions: 'UI.DataGridServerOptions',
  DataGridServerRequest: 'UI.DataGridServerRequest',
  DataGridViewSettings: 'UI.DataGridViewSettings',
  DataGridVirtualizationOptions: 'UI.DataGridVirtualizationOptions',
  DataGridSlots: 'UI.DataGridSlots',
  DataGridToolbarProps: 'UI.DataGridToolbarProps',
  DataGridEmptyStateProps: 'UI.DataGridEmptyStateProps',
  DataGridPaginationProps: 'UI.DataGridPaginationProps',
  'DataGridFooterContext<T>': 'UI.DataGridFooterContext<T>',
  DataGridColumnGroup: 'UI.DataGridColumnGroup',
  'DataGridSummaryRow<T>': 'UI.DataGridSummaryRow<T>',
  'DataGridAggregateContext<T>': 'UI.DataGridAggregateContext<T>',
  'DataGridRowGrouping<T>': 'UI.DataGridRowGrouping<T>',
  'DataGridRowGroup<T>': 'UI.DataGridRowGroup<T>',
  DataGridRowGroupValues: 'UI.DataGridRowGroupValues',
  DataGridColumnVirtualizationOptions: 'UI.DataGridColumnVirtualizationOptions',
  'DataState<T>': 'UI.DataStateProps<T>',
  AccordionItem: "Pick<ComponentProps<typeof UI.AccordionItem>, 'title' | 'children' | 'open' | 'ref'>",
  Alert: "Pick<ComponentProps<typeof UI.Alert>, 'action' | 'role' | 'severity' | 'variant' | 'icon' | 'ref'>",
  AlertTitle: "Pick<ComponentProps<typeof UI.AlertTitle>, 'as' | 'ref'>",
  Avatar: "Pick<ComponentProps<typeof UI.Avatar>, 'children' | 'role' | 'aria-label' | 'size' | 'shape' | 'color' | 'ref'>",
  Badge: "Pick<ComponentProps<typeof UI.Badge>, 'children' | 'count' | 'dot' | 'max' | 'offset' | 'size' | 'color' | 'variant' | 'ref'>",
  Box: "Pick<UI.BoxProps<keyof HTMLElementTagNameMap & keyof import('react').JSX.IntrinsicElements>, 'as'>",
  ButtonLink: "Pick<ComponentProps<typeof UI.ButtonLink>, 'children' | 'href' | 'render' | 'variant' | 'color' | 'size' | 'fullWidth' | 'iconOnly' | 'target' | 'aria-label' | 'onClick' | 'ref'>",
  Link: "Pick<ComponentProps<typeof UI.Link>, 'children' | 'href' | 'render' | 'color' | 'underline' | 'target' | 'showExternalIcon' | 'aria-label' | 'onClick' | 'ref'>",
  SplitButton: "Pick<ComponentProps<typeof UI.SplitButton>, 'children' | 'menu' | 'menuLabel' | 'menuPlacement' | 'onClick' | 'onSelect' | 'variant' | 'color' | 'size' | 'fullWidth' | 'loading' | 'disabled' | 'type' | 'className' | 'classNames' | 'ref'>",
  ColorPicker: 'ComponentProps<typeof UI.ColorPicker>',
  ColorPickerOption: 'Exclude<UI.ColorPickerOption, string>',
  ButtonGroup: "Pick<ComponentProps<typeof UI.ButtonGroup>, 'children' | 'aria-label' | 'aria-labelledby' | 'ref' | 'size'>",
  Card: "Pick<ComponentProps<typeof UI.Card>, 'variant' | 'shadowStrength' | 'ref'>",
  CardTitle: "Pick<ComponentProps<typeof UI.CardTitle>, 'as' | 'ref'>",
  // Chip is overloaded: a read-only Chip's ref is the span, a selectable or closable one's a button.
  // ComponentProps reads only the last (button) signature, so ref is declared for both elements. A union of
  // two React.Ref aliases prints as its expanded members, so the elements are joined inside one Ref.
  Chip: "Pick<UI.ChipProps, 'children' | 'onClick' | 'onClickCapture' | 'aria-pressed' | 'type' | 'variant' | 'closable' | 'closeLabel' | 'onClose' | 'disabled' | 'size' | 'color' | 'shape'> & import('react').RefAttributes<HTMLSpanElement | HTMLButtonElement>",
  'BarChart<T>': "Pick<UI.BarChartProps<T>, 'label' | 'motion' | 'data' | 'categoryKey' | 'series' | 'colors' | 'orientation' | 'stacked' | 'bordered' | 'maxBarSize' | 'valueLabels' | 'legend' | 'legendAlign' | 'legendToggle' | 'hiddenSeries' | 'defaultHiddenSeries' | 'onHiddenSeriesChange' | 'rangeSelection' | 'range' | 'defaultRange' | 'onRangeChange' | 'incompleteKeys' | 'formatCategory' | 'formatCategoryTick' | 'formatCategoryDetail' | 'formatValue' | 'formatTick' | 'height' | 'grid' | 'referenceLine' | 'referenceLines' | 'referenceBands' | 'tooltip' | 'value' | 'defaultValue' | 'onValueChange' | 'exportable' | 'exportFormats' | 'exportFileName' | 'classNames'> & import('react').RefAttributes<HTMLDivElement>",
  BarChartSeries: 'UI.BarChartSeries',
  'ComboChart<T>': "Pick<UI.ComboChartProps<T>, 'label' | 'motion' | 'data' | 'categoryKey' | 'series' | 'leftAxis' | 'rightAxis' | 'colors' | 'curve' | 'maxBarSize' | 'legend' | 'legendAlign' | 'legendToggle' | 'hiddenSeries' | 'defaultHiddenSeries' | 'onHiddenSeriesChange' | 'rangeSelection' | 'range' | 'defaultRange' | 'onRangeChange' | 'formatCategory' | 'formatCategoryTick' | 'formatCategoryDetail' | 'formatValue' | 'formatTick' | 'height' | 'grid' | 'tooltip' | 'value' | 'defaultValue' | 'onValueChange' | 'exportable' | 'exportFormats' | 'exportFileName' | 'classNames'> & import('react').RefAttributes<HTMLDivElement>",
  ComboChartBarSeries: 'UI.ComboChartBarSeries',
  ComboChartLineSeries: 'UI.ComboChartLineSeries',
  ComboChartAxis: 'UI.ComboChartAxis',
  ChartReferenceBand: 'UI.ChartReferenceBand',
  ChartReferenceLine: 'UI.ChartReferenceLine',
  WaterfallChart: "Pick<ComponentProps<typeof UI.WaterfallChart>, 'label' | 'items' | 'colors' | 'height' | 'maxBarSize' | 'grid' | 'legend' | 'legendAlign' | 'valueLabels' | 'formatTick' | 'formatValue' | 'tooltip' | 'value' | 'defaultValue' | 'onValueChange' | 'motion' | 'classNames' | 'exportable' | 'exportFormats' | 'exportFileName' | 'ref'>",
  GaugeChart: "Pick<ComponentProps<typeof UI.GaugeChart>, 'label' | 'value' | 'min' | 'max' | 'target' | 'bands' | 'size' | 'color' | 'formatValue' | 'motion' | 'ref'>",
  'LineChart<T>': "Pick<UI.LineChartProps<T>, 'label' | 'motion' | 'data' | 'categoryKey' | 'series' | 'colors' | 'domain' | 'curve' | 'area' | 'emphasizedKey' | 'markers' | 'legend' | 'legendAlign' | 'legendToggle' | 'hiddenSeries' | 'defaultHiddenSeries' | 'onHiddenSeriesChange' | 'rangeSelection' | 'range' | 'defaultRange' | 'onRangeChange' | 'summary' | 'formatCategory' | 'formatCategoryTick' | 'formatCategoryDetail' | 'formatValue' | 'formatTick' | 'height' | 'grid' | 'referenceLine' | 'referenceLines' | 'referenceBands' | 'tooltip' | 'value' | 'defaultValue' | 'onValueChange' | 'exportable' | 'exportFormats' | 'exportFileName' | 'classNames'> & import('react').RefAttributes<HTMLDivElement>",
  LineChartSeries: 'UI.LineChartSeries',
  Sparkline: "Pick<ComponentProps<typeof UI.Sparkline>, 'label' | 'motion' | 'data' | 'curve' | 'area' | 'color' | 'height' | 'endMarker' | 'formatValue' | 'ref'>",
  ProportionBar: "Pick<ComponentProps<typeof UI.ProportionBar>, 'label' | 'motion' | 'items' | 'colors' | 'size' | 'markers' | 'legend' | 'legendAlign' | 'tooltip' | 'formatValue' | 'classNames' | 'ref'>",
  ProportionBarItem: 'UI.ProportionBarItem',
  PieChart: "Pick<ComponentProps<typeof UI.PieChart>, 'label' | 'motion' | 'items' | 'variant' | 'colors' | 'size' | 'thickness' | 'sliceGap' | 'bordered' | 'center' | 'valueLabels' | 'valueLabelPlacement' | 'formatSliceLabel' | 'markers' | 'legend' | 'legendValues' | 'legendAlign' | 'tooltip' | 'formatValue' | 'formatShare' | 'value' | 'defaultValue' | 'onValueChange' | 'exportable' | 'exportFormats' | 'exportFileName' | 'classNames' | 'ref'>",
  PieChartItem: 'UI.PieChartItem',
  ChartMarker: "Pick<ComponentProps<typeof UI.ChartMarker>, 'marker' | 'color' | 'ref'>",
  CodeBlock: "Pick<ComponentProps<typeof UI.CodeBlock>, 'code' | 'language' | 'filename' | 'highlight' | 'format' | 'indentSize' | 'copy' | 'wrap' | 'maxHeight' | 'aria-label' | 'id' | 'onFocus' | 'onBlur' | 'className' | 'ref'>",
  Dialog: "Pick<ComponentProps<typeof UI.Dialog>, 'open' | 'defaultOpen' | 'onOpenChange' | 'modal' | 'closeOnBackdrop' | 'initialFocusRef' | 'aria-labelledby' | 'aria-describedby' | 'size' | 'motion' | 'variant' | 'ref'>",
  ConfirmDialog: "Pick<ComponentProps<typeof UI.ConfirmDialog>, 'open' | 'onOpenChange' | 'title' | 'onConfirm' | 'description' | 'confirmLabel' | 'cancelLabel' | 'retryLabel' | 'pendingLabel' | 'destructive' | 'pending' | 'error' | 'size' | 'closeOnBackdrop' | 'motion' | 'variant' | 'aria-describedby' | 'className' | 'ref'>",
  DialogTitle: "Pick<ComponentProps<typeof UI.DialogTitle>, 'as' | 'id'>",
  Divider: "Pick<ComponentProps<typeof UI.Divider>, 'orientation' | 'label' | 'decorative' | 'variant' | 'align'>",
  Drawer: "Pick<ComponentProps<typeof UI.Drawer>, 'open' | 'defaultOpen' | 'onOpenChange' | 'modal' | 'closeOnBackdrop' | 'initialFocusRef' | 'aria-labelledby' | 'aria-describedby' | 'side' | 'size' | 'motion' | 'variant' | 'ref'>",
  ImageViewer: "Pick<ComponentProps<typeof UI.ImageViewer>, 'images' | 'index' | 'defaultIndex' | 'onIndexChange' | 'open' | 'defaultOpen' | 'onOpenChange' | 'downloadable' | 'onDownload' | 'motion' | 'className' | 'classNames' | 'ref'>",
  ImageViewerImage: 'UI.ImageViewerImage',
  // Include every board option and ref. Only className is documented among native div attributes.
  KanbanBoard: "Omit<ComponentProps<typeof UI.KanbanBoard>, Exclude<keyof import('react').HTMLAttributes<HTMLDivElement>, 'className'>>",
  KanbanBoardColumn: 'UI.KanbanBoardColumn',
  KanbanBoardCard: 'UI.KanbanBoardCard',
  KanbanBoardAssignee: 'UI.KanbanBoardAssignee',
  KanbanBoardMove: 'UI.KanbanBoardMove',
  KanbanBoardSwimlanes: 'UI.KanbanBoardSwimlanes',
  KanbanBoardAssigneeChange: 'UI.KanbanBoardAssigneeChange',
  GanttChart: 'ComponentProps<typeof UI.GanttChart>',
  GanttChartTask: 'UI.GanttChartTask',
  GanttChartDependency: 'UI.GanttChartDependency',
  GanttChartCalendar: 'UI.GanttChartCalendar',
  GanttChartHoliday: 'UI.GanttChartHoliday',
  GanttChartTaskChange: 'UI.GanttChartTaskChange',
  GanttChartDependenciesChange: 'UI.GanttChartDependenciesChange',
  GanttChartDependencyChange: 'UI.GanttChartDependencyChange',
  GanttChartVirtualizationOptions: 'UI.GanttChartVirtualizationOptions',
  GanttChartIssue: 'UI.GanttChartIssue',
  GanttChartIssueOptions: 'UI.GanttChartIssueOptions',
  GanttChartCriticalPath: 'UI.GanttChartCriticalPath',
  TransferList: 'ComponentProps<typeof UI.TransferList>',
  TransferListItem: 'UI.TransferListItem',
  RichTextEditor: 'ComponentProps<typeof UI.RichTextEditor>',
  DrawerTitle: "Pick<ComponentProps<typeof UI.DrawerTitle>, 'as' | 'id'>",
  DropdownMenu: "Pick<ComponentProps<typeof UI.DropdownMenu>, 'trigger' | 'children' | 'label' | 'onSelect' | 'placement' | 'size' | 'open' | 'defaultOpen' | 'onOpenChange' | 'id' | 'classNames' | 'ref'>",
  DropdownMenuItem: "Pick<ComponentProps<typeof UI.DropdownMenuItem>, 'value' | 'children' | 'disabled' | 'color' | 'icon' | 'id' | 'className' | 'ref'>",
  DropdownMenuLink: "Pick<ComponentProps<typeof UI.DropdownMenuLink>, 'children' | 'href' | 'render' | 'icon' | 'target' | 'onClick' | 'ref'>",
  FileUpload: "Pick<ComponentProps<typeof UI.FileUpload>, 'label' | 'triggerLabel' | 'hideLabel' | 'accept' | 'maxSizeBytes' | 'maxFiles' | 'maxTotalSizeBytes' | 'multiple' | 'append' | 'name' | 'form' | 'required' | 'requiredMark' | 'disabled' | 'helperText' | 'error' | 'files' | 'attachments' | 'onAttachmentRemove' | 'invalidFileBehavior' | 'onFilesChange' | 'onInvalidFiles' | 'labelPosition' | 'className' | 'classNames' | 'ref'>",
  FileUploadAttachment: 'UI.FileUploadAttachment',
  SelectableList: "Pick<ComponentProps<typeof UI.SelectableList>, 'aria-label' | 'aria-labelledby' | 'children' | 'maxHeight' | 'fillHeight' | 'ref'>",
  SelectableListItem: "Pick<ComponentProps<typeof UI.SelectableListItem>, 'aria-pressed' | 'onClick' | 'disabled' | 'type'>",
  Popover: "Pick<ComponentProps<typeof UI.Popover>, 'trigger' | 'children' | 'label' | 'open' | 'defaultOpen' | 'onOpenChange' | 'placement' | 'id' | 'classNames' | 'ref'>",
  Progress: "Pick<ComponentProps<typeof UI.Progress>, 'value' | 'max' | 'aria-label' | 'aria-labelledby' | 'color' | 'thickness'>",
  CircleProgress: "Pick<ComponentProps<typeof UI.CircleProgress>, 'value' | 'max' | 'label' | 'color' | 'ref'>",
  SegmentedProgress: "Pick<ComponentProps<typeof UI.SegmentedProgress>, 'value' | 'total' | 'label' | 'ref' | 'color'>",
  Segmented: "Pick<ComponentProps<typeof UI.Segmented>, 'options' | 'label' | 'value' | 'defaultValue' | 'onValueChange' | 'id' | 'onFocus' | 'onBlur' | 'name' | 'disabled' | 'size' | 'motion' | 'motionDuration' | 'className' | 'classNames' | 'ref'>",
  SegmentedOption: "Pick<UI.SegmentedOption, 'value' | 'label' | 'disabled'>",
  Checkbox: "Pick<ComponentProps<typeof UI.Checkbox>, 'label' | 'description' | 'checked' | 'defaultChecked' | 'name' | 'value' | 'onChange' | 'disabled' | 'readOnly' | 'required' | 'ref' | 'indeterminate' | 'size' | 'hideLabel' | 'className' | 'classNames'>",
  Radio: "Pick<ComponentProps<typeof UI.Radio>, 'label' | 'description' | 'checked' | 'defaultChecked' | 'name' | 'value' | 'onChange' | 'disabled' | 'readOnly' | 'required' | 'ref' | 'size' | 'hideLabel' | 'className' | 'classNames'>",
  Switch: "Pick<ComponentProps<typeof UI.Switch>, 'label' | 'description' | 'checked' | 'defaultChecked' | 'name' | 'value' | 'onChange' | 'disabled' | 'readOnly' | 'required' | 'ref' | 'size' | 'hideLabel' | 'className' | 'classNames'>",
  CheckboxGroup: "Pick<ComponentProps<typeof UI.CheckboxGroup>, 'label' | 'children' | 'value' | 'defaultValue' | 'onValueChange' | 'id' | 'onFocus' | 'onBlur' | 'name' | 'required' | 'requiredMark' | 'disabled' | 'helperText' | 'error' | 'aria-invalid' | 'aria-describedby' | 'orientation' | 'size' | 'hideLabel' | 'labelPosition' | 'className' | 'classNames' | 'ref'>",
  RadioGroup: "Pick<ComponentProps<typeof UI.RadioGroup>, 'label' | 'children' | 'value' | 'defaultValue' | 'onValueChange' | 'id' | 'onFocus' | 'onBlur' | 'name' | 'required' | 'requiredMark' | 'disabled' | 'helperText' | 'error' | 'aria-invalid' | 'aria-describedby' | 'orientation' | 'size' | 'hideLabel' | 'labelPosition' | 'className' | 'classNames' | 'ref'>",
  Slider: "Pick<ComponentProps<typeof UI.Slider>, 'label' | 'hideLabel' | 'value' | 'defaultValue' | 'min' | 'max' | 'step' | 'onValueChange' | 'name' | 'disabled' | 'readOnly' | 'aria-label' | 'aria-labelledby' | 'size' | 'ref' | 'className' | 'classNames'>",
  Slides: "Pick<ComponentProps<typeof UI.Slides>, 'slides' | 'index' | 'defaultIndex' | 'onIndexChange' | 'label' | 'height' | 'id' | 'onFocus' | 'onBlur' | 'className' | 'ref'>",
  SlideTitle: "Pick<ComponentProps<typeof UI.SlideTitle>, 'as' | 'size' | 'weight' | 'align' | 'ref'>",
  Skeleton: "Pick<ComponentProps<typeof UI.Skeleton>, 'shape' | 'width' | 'height' | 'animation' | 'ref'>",
  Spinner: "Pick<ComponentProps<typeof UI.Spinner>, 'label' | 'variant' | 'size' | 'color' | 'speed' | 'delay' | 'thickness' | 'track' | 'ref'>",
  RingSpinner: "Pick<ComponentProps<typeof UI.RingSpinner>, 'label' | 'size' | 'color' | 'speed' | 'delay' | 'thickness' | 'track' | 'arcLength' | 'ref'>",
  DualRingSpinner: "Pick<ComponentProps<typeof UI.DualRingSpinner>, 'label' | 'size' | 'color' | 'speed' | 'delay' | 'thickness' | 'track' | 'gap' | 'ref'>",
  DotsSpinner: "Pick<ComponentProps<typeof UI.DotsSpinner>, 'label' | 'size' | 'color' | 'speed' | 'delay' | 'count' | 'dotSize' | 'gap' | 'animation' | 'ref'>",
  BarsSpinner: "Pick<ComponentProps<typeof UI.BarsSpinner>, 'label' | 'size' | 'color' | 'speed' | 'delay' | 'count' | 'barWidth' | 'gap' | 'radius' | 'ref'>",
  Stepper: "Pick<ComponentProps<typeof UI.Stepper>, 'steps' | 'currentStep' | 'ref'>",
  Grid: "Pick<ComponentProps<typeof UI.Grid>, 'container' | 'columns' | 'size' | 'rowSpan' | 'gap' | 'rowGap' | 'columnGap' | 'alignItems' | 'justifyItems' | 'alignSelf' | 'justifySelf' | 'ref'>",
  Table: "Pick<ComponentProps<typeof UI.Table>, 'scrollLabel' | 'ref' | 'size' | 'interactive' | 'showColumnDividers' | 'showSideBorders' | 'maxHeight' | 'fillHeight'>",
  TableContainer: "Pick<ComponentProps<typeof UI.TableContainer>, 'label'>",
  TableHeaderCell: "Pick<ComponentProps<typeof UI.TableHeaderCell>, 'scope'>",
  Pagination: "Pick<ComponentProps<typeof UI.Pagination>, 'page' | 'pageCount' | 'onPageChange' | 'previousLabel' | 'nextLabel' | 'pageLabel' | 'aria-label' | 'size' | 'ref'>",
  Timeline: "Pick<ComponentProps<typeof UI.Timeline>, 'items' | 'classNames' | 'className' | 'ref'>",
  TimelineItem: 'UI.TimelineItem',
  Tabs: "Pick<ComponentProps<typeof UI.Tabs>, 'items' | 'label' | 'value' | 'defaultValue' | 'onValueChange' | 'onClose' | 'menuItems' | 'onCloseMany' | 'orientation' | 'size' | 'id' | 'onFocus' | 'onBlur' | 'showScrollButtons' | 'showAllTabsButton' | 'className' | 'classNames' | 'ref'>",
  TabsMenuItem: "Pick<UI.TabsMenuItem, 'value' | 'label' | 'disabled' | 'onSelect'>",
  ExternalTabOption: "Pick<UI.ExternalTabOption, 'value' | 'label' | 'disabled' | 'closable' | 'closeLabel' | 'tabId' | 'panelId'>",
  TabOption: "Pick<UI.TabOption, 'value' | 'label' | 'content' | 'disabled' | 'closable' | 'closeLabel'>",
  TextField: "Pick<ComponentProps<typeof UI.TextField>, 'label' | 'name' | 'value' | 'defaultValue' | 'onChange' | 'required' | 'requiredMark' | 'readOnly' | 'disabled' | 'helperText' | 'error' | 'ref' | 'type' | 'hideLabel' | 'clearable' | 'action' | 'prefix' | 'suffix' | 'prefixDecorative' | 'suffixDecorative' | 'variant' | 'className' | 'classNames' | 'alignment' | 'labelPosition' | 'size'>",
  TextArea: "Pick<ComponentProps<typeof UI.TextArea>, 'label' | 'name' | 'value' | 'defaultValue' | 'onChange' | 'required' | 'requiredMark' | 'readOnly' | 'disabled' | 'helperText' | 'error' | 'ref' | 'rows' | 'maxLength' | 'variant' | 'alignment' | 'hideLabel' | 'labelPosition' | 'className' | 'classNames' | 'size' | 'autoHeight' | 'maxRows'>",
  Toast: "Pick<ComponentProps<typeof UI.Toast>, 'children' | 'severity' | 'action' | 'onClose' | 'closeLabel' | 'role' | 'variant' | 'icon' | 'ref'>",
  ToastProvider: 'ComponentProps<typeof UI.ToastProvider>',
  ToastController: 'UI.ToastController',
  ToastOptions: 'UI.ToastOptions',
  Tooltip: "Pick<ComponentProps<typeof UI.Tooltip>, 'content' | 'children' | 'enterDelay' | 'leaveDelay' | 'placement' | 'open' | 'defaultOpen' | 'onOpenChange' | 'id' | 'ref'>",
  EmptyState: "Pick<ComponentProps<typeof UI.EmptyState>, 'title' | 'titleAs' | 'icon' | 'description' | 'actions' | 'size' | 'className' | 'ref'>",
  DescriptionList: "Pick<ComponentProps<typeof UI.DescriptionList>, 'labelPosition' | 'columns' | 'emptyValue' | 'aria-label' | 'aria-labelledby' | 'children' | 'ref'>",
  DescriptionListItem: "Pick<ComponentProps<typeof UI.DescriptionListItem>, 'label' | 'children' | 'fullWidth' | 'emptyValue' | 'className' | 'classNames' | 'ref'>",
  'TreeGrid<T>': "UI.TreeGridProps<T> & import('react').RefAttributes<HTMLDivElement>",
  'TreeGridColumn<T>': 'UI.TreeGridColumn<T>',
  TreeGridSort: 'UI.TreeGridSort',
  Tree: "Pick<ComponentProps<typeof UI.Tree>, 'items' | 'label' | 'value' | 'defaultValue' | 'onValueChange' | 'expanded' | 'defaultExpanded' | 'onExpandedChange' | 'expandToCurrent' | 'variant' | 'name' | 'showSelectedBackground' | 'size' | 'id' | 'onFocus' | 'onBlur' | 'className' | 'classNames' | 'ref'>",
  TreeNode: "Pick<UI.TreeNode, 'value' | 'label' | 'children' | 'href' | 'disabled'>",
  Heading: "Pick<ComponentProps<typeof UI.Heading>, 'as' | 'size' | 'color' | 'align' | 'truncate' | 'lineClamp' | 'tabularNums' | 'children' | 'ref'>",
  Text: "Pick<ComponentProps<typeof UI.Text>, 'as' | 'weight' | 'color' | 'align' | 'truncate' | 'lineClamp' | 'tabularNums' | 'children' | 'ref'>",
  Caption: "Pick<ComponentProps<typeof UI.Caption>, 'as' | 'color' | 'align' | 'truncate' | 'lineClamp' | 'tabularNums' | 'children' | 'ref'>",
};

// Pilot: these contracts read each package-declared prop's description and default from
// its TSDoc, so one comment feeds both the IDE help and the docs table. Props inherited
// from React's HTML attributes keep [name, default, description] rows in the table.
// TextArea joins because it shares the TextField table; shared rows need identical TSDoc.
export const sourceDocumentedContracts = ['Button', 'TextField', 'TextArea'];

// A package-declared prop of a source-documented contract whose description deliberately
// stays in the table. Each entry needs the reason; unused entries fail the check.
export const descriptionExceptions = {};

// The declaration bundler can reorder equivalent unions. Normalize the type AST
// so that harmless ordering differences do not hide a real source/declaration drift.
export function canonicalType(text) {
  const file = ts.createSourceFile('api-type.ts', `type API = ${text};`, ts.ScriptTarget.Latest, true);
  const printer = ts.createPrinter({removeComments: true});
  const transformed = ts.transform(file.statements[0].type, [context => root => {
    function visit(node) {
      if (ts.isUnionTypeNode(node)) {
        const types = node.types.map(type => ts.visitNode(type, visit));
        types.sort((left, right) => printer.printNode(ts.EmitHint.Unspecified, left, file).localeCompare(printer.printNode(ts.EmitHint.Unspecified, right, file), 'en'));
        return ts.factory.updateUnionTypeNode(node, types);
      }
      return ts.visitEachChild(node, visit, context);
    }
    return ts.visitNode(root, visit);
  }]);
  const result = printer.printNode(ts.EmitHint.Unspecified, transformed.transformed[0], file).replace(/\s*\n\s*/g, ' ');
  transformed.dispose();
  return result;
}

/** Extract the exported API, never the component's implementation parameter types. */
export function collectPublicAPI({entryPath = resolve(packageRoot, 'dist/index.d.ts'), definitions = contracts, documented = sourceDocumentedContracts} = {}) {
  const probePath = resolve(siteRoot, 'dist/__api_docs_probe__.tsx');
  const names = Object.keys(definitions);
  const source = `import type { ComponentProps } from 'react';
import * as UI from '@idenflu/idf-ui-react';
${names.map((name, index) => `type Contract${index}${name.includes('<T>') ? '<T>' : ''} = ${definitions[name]};`).join('\n')}`;
  const options = {
    strict: true, noEmit: true, skipLibCheck: true,
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX,
    // Only types reached through the public imports belong to this probe.
    // Automatic @types discovery otherwise changes React aliases with the CWD.
    types: [], esModuleInterop: true, baseUrl: packageRoot,
    paths: {...publicTypePaths, '@idenflu/idf-ui-react': [entryPath]},
  };
  const host = ts.createCompilerHost(options);
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (file, languageVersion, ...args) => file === probePath
    ? ts.createSourceFile(file, source, languageVersion, true, ts.ScriptKind.TSX)
    : original(file, languageVersion, ...args);
  const program = ts.createProgram([probePath], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: file => file, getCurrentDirectory: () => packageRoot, getNewLine: () => '\n',
  }));
  const checker = program.getTypeChecker();
  const probe = program.getSourceFile(probePath);
  const moduleImport = probe.statements.find(node => ts.isImportDeclaration(node) && node.moduleSpecifier.text === '@idenflu/idf-ui-react');
  const moduleSymbol = checker.getSymbolAtLocation(moduleImport.moduleSpecifier);
  const exportedNames = new Set(checker.getExportsOfModule(moduleSymbol).map(symbol => symbol.name));
  // Sources that import react-dom load its augmentation of the react module, and the
  // checker then prints ReactNode instead of React.ReactNode. Keep one spelling.
  const reactImport = probe.statements.find(node => ts.isImportDeclaration(node) && node.moduleSpecifier.text === 'react');
  const reactNames = checker.getExportsOfModule(checker.getSymbolAtLocation(reactImport.moduleSpecifier))
    .map(symbol => symbol.name).filter(name => /^\w+$/.test(name) && !exportedNames.has(name));
  const bareReactNames = new RegExp(`(?<![\\w.$'"-])(?:${reactNames.join('|')})(?![\\w$?:'"-])`, 'g');
  const format = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;
  const privateAliases = new Map();
  const privateNames = new Set();
  for (const file of program.getSourceFiles()) {
    if (file.fileName.includes('/node_modules/') || file === probe) continue;
    for (const declaration of file.statements) {
      if ((ts.isInterfaceDeclaration(declaration) || ts.isTypeAliasDeclaration(declaration)) && !exportedNames.has(declaration.name.text)) privateNames.add(declaration.name.text);
      if (!ts.isTypeAliasDeclaration(declaration) || exportedNames.has(declaration.name.text)) continue;
      const type = checker.getTypeFromTypeNode(declaration.type);
      privateAliases.set(declaration.name.text, checker.typeToString(type, probe, format | ts.TypeFormatFlags.InTypeAlias).replace(bareReactNames, 'React.$&'));
    }
  }
  function render(type) {
    let text = checker.typeToString(type, probe, format).replace(/\bUI\./g, '').replace(bareReactNames, 'React.$&');
    // Bundlers rename private aliases (for example Size$1). Expand these so that
    // documentation exposes usable types rather than internal declaration names.
    for (let pass = 0; pass < privateAliases.size; pass++) {
      const previous = text;
      for (const [name, value] of privateAliases) {
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        text = text.replace(new RegExp(`(?<![\\w.$])${escaped}(?![\\w$])`, 'g'), `(${value.replace(/\bUI\./g, '')})`);
      }
      if (text === previous) break;
    }
    return canonicalType(text);
  }
  const internalNames = new RegExp(`(?<![\\w.$-])(?:${[...privateNames].map(name => name.replace(/[$]/g, '\\$&')).join('|') || '(?!)'})(?![\\w$])`, 'g');
  const leaks = [];
  // A prop is the package's when any declaration lives outside node_modules; otherwise React declared it.
  const isOwn = symbol => Boolean(symbol.declarations?.some(declaration => !declaration.getSourceFile().fileName.includes('/node_modules/')));
  // Read the comment from the declaration the user's IDE shows.
  function documentation(contract, symbol) {
    if (!isOwn(symbol)) return {source: 'inherited'};
    const text = parts => ts.displayPartsToString(parts ?? []).trim();
    const tags = symbol.getJsDocTags(checker);
    const description = normalizeDocText(text(symbol.getDocumentationComment(checker)));
    const defaultValue = tags.filter(tag => tag.name === 'defaultValue').map(tag => normalizeDocText(text(tag.text)));
    const examples = tags.filter(tag => tag.name === 'example').map(tag => text(tag.text));
    const entry = {
      source: 'package',
      ...(description ? {description} : {}),
      ...(defaultValue.length ? {defaultValue: defaultValue[0]} : {}),
      ...(examples.length ? {examples} : {}),
    };
    const exposed = [...new Set([description, ...defaultValue, ...examples].join('\n').match(internalNames) ?? [])];
    if (exposed.length) leaks.push(`${contract}.${symbol.name} (${exposed.join(', ')})`);
    return entry;
  }
  const aliases = probe.statements.filter(ts.isTypeAliasDeclaration);
  const metadata = {
    schemaVersion: 2,
    source: '@idenflu/idf-ui-react public declarations',
    contracts: Object.fromEntries(aliases.map((alias, index) => [names[index], Object.fromEntries(
      checker.getPropertiesOfType(checker.getTypeAtLocation(alias))
        // React's key is not a prop, but a chart series has a key of its own.
        .filter(symbol => symbol.name !== 'key' || isOwn(symbol))
        .sort((left, right) => left.name.localeCompare(right.name, 'en'))
        .map(symbol => [symbol.name, {
          type: render(checker.getTypeOfSymbolAtLocation(symbol, alias)),
          optional: Boolean(symbol.flags & ts.SymbolFlags.Optional),
          ...(documented.includes(names[index]) ? documentation(names[index], symbol) : {}),
        }]),
    )])),
  };
  if (leaks.length) throw new Error(`TSDoc shown in the API tables names internal types that users cannot import: ${leaks.join(', ')}. Describe the values instead.`);
  return metadata;
}

/** Comments wrap at 80 columns; the table and the metadata keep one line per paragraph. */
export function normalizeDocText(text) {
  return text.split(/\n\s*\n/).map(paragraph => paragraph.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean).join('\n\n');
}

// Props a component declares in the package, as opposed to the native HTML and React
// attributes it inherits. A Pick contract must list each of them; a prop that is deliberately
// left out of the reference tables needs an entry here with the reason.
export const contractExclusions = {
  ExternalTabOption: { content: '외부 패널의 내용은 앱이 렌더링합니다. 내부 패널과 동시에 전달하지 못하도록 never로 선언합니다.' },
  Badge: { shape: '텍스트 Badge 전용 속성으로, 알림 대상에 붙이는 count와 dot에서는 사용할 수 없습니다. Migration에서 전환 방법을 안내합니다.' },
};

/** Own props of every Pick contract's base type that the contract does not list. */
export function collectMissingOwnProperties({entryPath = resolve(packageRoot, 'dist/index.d.ts'), definitions = contracts, exclusions = contractExclusions} = {}) {
  const picks = Object.entries(definitions).flatMap(([name, text]) => {
    const file = ts.createSourceFile('contract.ts', `type C = ${text};`, ts.ScriptTarget.Latest, true);
    const type = file.statements[0].type;
    return ts.isTypeReferenceNode(type) && type.typeName.getText(file) === 'Pick' && type.typeArguments?.length === 2
      ? [[name, type.typeArguments[0].getText(file)]]
      : [];
  });
  const probePath = resolve(siteRoot, 'dist/__api_own_probe__.tsx');
  const source = `import type { ComponentProps } from 'react';
import * as UI from '@idenflu/idf-ui-react';
${picks.map(([name, base], index) => `type Base${index}${name.includes('<T>') ? '<T>' : ''} = ${base};`).join('\n')}`;
  const options = {
    strict: true, noEmit: true, skipLibCheck: true,
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX,
    types: [], esModuleInterop: true, baseUrl: packageRoot,
    paths: {...publicTypePaths, '@idenflu/idf-ui-react': [entryPath]},
  };
  const host = ts.createCompilerHost(options);
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (file, languageVersion, ...args) => file === probePath
    ? ts.createSourceFile(file, source, languageVersion, true, ts.ScriptKind.TSX)
    : original(file, languageVersion, ...args);
  const program = ts.createProgram([probePath], options, host);
  const checker = program.getTypeChecker();
  const probe = program.getSourceFile(probePath);
  const contractsMetadata = collectPublicAPI({entryPath, definitions}).contracts;
  const missing = [];
  probe.statements.filter(ts.isTypeAliasDeclaration).forEach((alias, index) => {
    const [name] = picks[index];
    for (const symbol of checker.getPropertiesOfType(checker.getTypeAtLocation(alias))) {
      const own = symbol.declarations?.some(declaration => !declaration.getSourceFile().fileName.includes('/node_modules/'));
      if (!own || Object.hasOwn(contractsMetadata[name], symbol.name) || exclusions[name]?.[symbol.name]) continue;
      missing.push(`${name}.${symbol.name}`);
    }
  });
  return missing.sort();
}

export function validateContractCompleteness(missing) {
  if (missing.length) throw new Error(`Public API contracts omit props the components declare. Add them to the contract and the reference tables, or to contractExclusions with a reason: ${missing.join(', ')}`);
}

const serialize = metadata => `${JSON.stringify(metadata, null, 2)}\n`;

function firstMetadataDifference(expected, actual, path = 'metadata') {
  if (Object.is(expected, actual)) return null;
  if (expected && actual && typeof expected === 'object' && typeof actual === 'object') {
    const expectedKeys = Object.keys(expected), actualKeys = Object.keys(actual);
    for (const key of new Set([...expectedKeys, ...actualKeys])) {
      const difference = firstMetadataDifference(expected[key], actual[key], `${path}.${key}`);
      if (difference) return difference;
    }
    if (expectedKeys.join('\0') !== actualKeys.join('\0')) return `${path}: property order differs`;
    return null;
  }
  return `${path}: expected ${JSON.stringify(expected) ?? 'undefined'}; actual ${JSON.stringify(actual) ?? 'undefined'}`;
}

/**
 * Every contract property whose generated entry differs, as Contract.prop (fields), so a
 * stale file names each component and prop rather than only the first JSON path.
 */
export function metadataDifferences(expected, actual) {
  const differences = [];
  for (const key of new Set([...Object.keys(expected ?? {}), ...Object.keys(actual ?? {})])) {
    if (key !== 'contracts' && JSON.stringify(expected?.[key]) !== JSON.stringify(actual?.[key])) differences.push(key);
  }
  const expectedContracts = expected?.contracts ?? {}, actualContracts = actual?.contracts ?? {};
  for (const contract of new Set([...Object.keys(expectedContracts), ...Object.keys(actualContracts)])) {
    const left = expectedContracts[contract], right = actualContracts[contract];
    if (!left || !right) {
      differences.push(`${contract} (${left ? 'missing from the generated file' : 'no longer public'})`);
      continue;
    }
    for (const property of new Set([...Object.keys(left), ...Object.keys(right)])) {
      if (!left[property] || !right[property]) {
        differences.push(`${contract}.${property} (${left[property] ? 'missing from the generated file' : 'no longer public'})`);
        continue;
      }
      const fields = [...new Set([...Object.keys(left[property]), ...Object.keys(right[property])])]
        .filter(field => JSON.stringify(left[property][field]) !== JSON.stringify(right[property][field]));
      if (fields.length) differences.push(`${contract}.${property} (${fields.join(', ')})`);
    }
    if (!differences.some(item => item.startsWith(`${contract}.`)) && Object.keys(left).join('\0') !== Object.keys(right).join('\0')) differences.push(`${contract} (property order)`);
  }
  return differences;
}

const listDifferences = (expected, actual) => {
  const differences = metadataDifferences(expected, actual);
  return differences.length > 20 ? `${differences.slice(0, 20).join(', ')} and ${differences.length - 20} more` : differences.join(', ');
};

export function assertMetadataCurrent(expected, actual) {
  if (serialize(expected) !== serialize(actual)) {
    throw new Error(`Public API table metadata is stale: ${listDifferences(expected, actual)}. Build the React declarations, then run npm run docs:api and review the diff.\nFirst difference at ${firstMetadataDifference(expected, actual)}.`);
  }
}

export function assertDeclarationsCurrent(source, declarations) {
  if (serialize(source) !== serialize(declarations)) {
    throw new Error(`Public declarations do not match the source exports: ${listDifferences(source, declarations)}. Build the React package before checking or generating API documentation.`);
  }
}

export function validateAPICoverage(metadata, documented) {
  const missing = [];
  for (const [contract, properties] of Object.entries(metadata.contracts)) {
    for (const property of Object.keys(properties)) {
      if (!documented.get(contract)?.has(property)) missing.push(`${contract}.${property}`);
    }
  }
  if (missing.length) throw new Error(`Public API properties missing from the reference tables: ${missing.join(', ')}`);
}

function unwrap(node) {
  while (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) node = node.expression;
  return node;
}

/** Validate the actual table rows consumed by the docs site, including shared/spread rows. */
export function validateAPIDocument(source, metadata, fileName = 'api-reference.tsx', sharedSources = new Map()) {
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const declarations = new Map();
  function variablesIn(sourceFile) {
    if (declarations.has(sourceFile.fileName)) return declarations.get(sourceFile.fileName);
    const variables = new Map();
    declarations.set(sourceFile.fileName, variables);
    function visitVariables(node) {
      if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) variables.set(node.name.text, node.initializer);
      ts.forEachChild(node, visitVariables);
    }
    visitVariables(sourceFile);
    for (const statement of sourceFile.statements.filter(ts.isImportDeclaration)) {
      const bindings = statement.importClause?.namedBindings;
      if (!bindings || !ts.isNamedImports(bindings)) continue;
      const importedPath = resolve(dirname(sourceFile.fileName), `${statement.moduleSpecifier.text}.tsx`);
      const imported = sharedSources.get(importedPath);
      if (imported === undefined) continue;
      const exports = variablesIn(ts.createSourceFile(importedPath, imported, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
      for (const element of bindings.elements) {
        const value = exports.get((element.propertyName ?? element.name).text);
        if (value) variables.set(element.name.text, value);
      }
    }
    return variables;
  }
  const fail = (node, message) => {
    const owner = node.getSourceFile();
    const {line} = owner.getLineAndCharacterOfPosition(node.getStart(owner));
    throw new Error(`${owner.fileName}:${line + 1}: ${message}`);
  };
  function array(node, resolving = new Set()) {
    node = unwrap(node);
    if (ts.isIdentifier(node)) {
      const value = variablesIn(node.getSourceFile()).get(node.text);
      if (!value || resolving.has(value)) fail(node, `Cannot resolve API table rows: ${node.text}`);
      return array(value, new Set([...resolving, value]));
    }
    if (!ts.isArrayLiteralExpression(node)) fail(node, 'API table rows must be a literal array or a const array.');
    return node.elements.flatMap(element => ts.isSpreadElement(element) ? array(element.expression, resolving) : [element]);
  }
  let tables = 0;
  let properties = 0;
  const documented = new Map();
  const editorial = new Map();
  const add = (map, name, property) => {
    if (!map.has(name)) map.set(name, new Set());
    map.get(name).add(property);
  };
  const missingReason = entry => entry.source === 'inherited' ? 'because React declares it'
    : entry.source === 'package' ? 'because its declaration has no comment'
      : 'because its contract does not read TSDoc';
  function visit(node) {
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      const attrs = node.attributes.properties.filter(ts.isJsxAttribute);
      const contract = attrs.find(attr => attr.name.getText(file) === 'contracts');
      if (contract) {
        const initializer = contract.initializer;
        const expression = ts.isJsxExpression(initializer) ? initializer.expression : initializer;
        const contractNames = ts.isStringLiteral(expression) ? [expression.text] : array(expression).map(item => {
          if (!ts.isStringLiteral(item)) fail(item, 'API contracts must use literal names.');
          return item.text;
        });
        for (const name of contractNames) if (!metadata.contracts[name]) fail(contract, `Unknown public API contract: ${name}`);
        const rows = attrs.find(attr => attr.name.getText(file) === 'rows');
        if (!rows?.initializer || !ts.isJsxExpression(rows.initializer)) fail(node, 'API tables must pass explicit rows.');
        for (const row of array(rows.initializer.expression)) {
          const cells = array(row);
          if (![1, 3].includes(cells.length) || !ts.isStringLiteral(cells[0])) fail(row, 'API property rows must contain [name] to read its TSDoc or [name, default, description]; types come from public declarations.');
          const fromSource = cells.length === 1;
          const propertyNames = cells[0].text.split('/').map(name => name.trim());
          if (fromSource && propertyNames.length > 1) fail(cells[0], `A row that reads TSDoc names one property so that each prop keeps its own description: ${cells[0].text}.`);
          for (const property of propertyNames) {
            const matching = contractNames.filter(name => Object.hasOwn(metadata.contracts[name], property));
            if (!matching.length) fail(cells[0], `Unknown property ${property} in ${contractNames.join(' / ')}.`);
            if (fromSource) {
              const entries = matching.map(name => metadata.contracts[name][property]);
              const undocumented = matching.filter(name => !metadata.contracts[name][property].description);
              if (undocumented.length) fail(cells[0], `${undocumented.map(name => `${name}.${property}`).join(', ')} has no TSDoc description ${missingReason(metadata.contracts[undocumented[0]][property])}. Write [name, default, description] instead.`);
              if (new Set(entries.map(entry => JSON.stringify([entry.description, entry.defaultValue ?? null, entry.optional]))).size > 1) {
                fail(cells[0], `${matching.join(' / ')}.${property}: the TSDoc descriptions or defaults differ. Use the same comment in each declaration or document the prop in separate tables.`);
              }
            }
            for (const name of matching) {
              add(documented, name, property);
              if (!fromSource) add(editorial, name, property);
            }
            properties++;
          }
        }
        tables++;
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return {tables, properties, documented, editorial};
}

/**
 * Package-declared props of source-documented contracts need a TSDoc summary and an
 * explicit @defaultValue, and their rows must read them instead of repeating them.
 * Inherited props and descriptionExceptions keep their editorial rows.
 */
export function validateSourceDocumentation(metadata, editorial, exceptions = descriptionExceptions) {
  const missing = [], missingDefaults = [], requiredDefaults = [], repeated = [], unusedExceptions = [];
  let described = 0, inherited = 0, excepted = 0;
  for (const [contract, properties] of Object.entries(metadata.contracts)) {
    for (const [property, entry] of Object.entries(properties)) {
      const name = `${contract}.${property}`;
      if (entry.source === 'inherited') inherited++;
      if (entry.source !== 'package') continue;
      if (exceptions[contract]?.[property]) {
        if (editorial.get(contract)?.has(property)) excepted++;
        else unusedExceptions.push(`${name} (the table reads its TSDoc)`);
        continue;
      }
      if (!entry.description) missing.push(name);
      else described++;
      if (entry.optional && entry.defaultValue === undefined) missingDefaults.push(name);
      if (!entry.optional && entry.defaultValue !== undefined) requiredDefaults.push(name);
      if (editorial.get(contract)?.has(property)) repeated.push(name);
    }
  }
  for (const [contract, properties] of Object.entries(exceptions)) {
    for (const property of Object.keys(properties)) {
      if (metadata.contracts[contract]?.[property]?.source !== 'package') unusedExceptions.push(`${contract}.${property} (not a package prop of a source-documented contract)`);
    }
  }
  const problems = [
    missing.length && `Missing TSDoc descriptions. Add a comment, or a descriptionExceptions entry with the reason: ${missing.join(', ')}`,
    missingDefaults.length && `Missing @defaultValue. Write the condition when the default depends on context: ${missingDefaults.join(', ')}`,
    requiredDefaults.length && `Required props cannot declare @defaultValue: ${requiredDefaults.join(', ')}`,
    repeated.length && `Table rows repeat descriptions that live in TSDoc. Use [name] so the table reads the comment: ${repeated.join(', ')}`,
    unusedExceptions.length && `Unused descriptionExceptions entries: ${unusedExceptions.join(', ')}`,
  ].filter(Boolean);
  if (problems.length) throw new Error(problems.join('\n'));
  return {described, inherited, excepted};
}

export async function checkAPIDocuments({write = false} = {}) {
  const metadata = collectPublicAPI();
  assertDeclarationsCurrent(collectPublicAPI({entryPath: resolve(packageRoot, 'src/index.ts')}), metadata);
  if (!write) assertMetadataCurrent(metadata, JSON.parse(await readFile(apiMetadataPath, 'utf8')));
  let tables = 0;
  let properties = 0;
  const documented = new Map();
  const editorial = new Map();
  const sharedPath = resolve(siteRoot, 'pages/components/field-api-table.tsx');
  const sharedSources = new Map([[sharedPath, await readFile(sharedPath, 'utf8')]]);
  for (const file of apiDocumentFiles) {
    const result = validateAPIDocument(await readFile(file, 'utf8'), metadata, file, sharedSources);
    if (!result.tables) throw new Error(`${file} has no public API tables.`);
    tables += result.tables;
    properties += result.properties;
    for (const [target, source] of [[documented, result.documented], [editorial, result.editorial]]) {
      for (const [name, properties] of source) {
        if (!target.has(name)) target.set(name, new Set());
        for (const property of properties) target.get(name).add(property);
      }
    }
  }
  validateAPICoverage(metadata, documented);
  const sources = validateSourceDocumentation(metadata, editorial);
  validateContractCompleteness(collectMissingOwnProperties());
  if (write) await writeFile(apiMetadataPath, serialize(metadata));
  return {tables, properties, ...sources};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await checkAPIDocuments({write: process.argv.includes('--write')});
    console.log(`Public API documentation: ${result.tables} tables, ${result.properties} property references checked. TSDoc supplies ${result.described} descriptions and defaults for ${sourceDocumentedContracts.join(', ')}; their ${result.inherited} inherited props, ${result.excepted} exceptions and the other contracts use table text.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
