import { DesignTokensDemos } from "./foundations/tokens/page";
import { MotionDemos } from "./foundations/motion/page";
import { ElevationDemos } from "./foundations/elevation/page";
import { BorderRadiusDemos } from "./foundations/border-radius/page";
import { SpacingDemos } from "./foundations/spacing/page";
import { CustomizationPage } from "./getting-started/customization/page";
import { OverviewPage } from "./getting-started/overview/page";
import { InstallationPage } from "./getting-started/installation/page";
import { ColorDemos, usage as colorDemosUsage } from "./foundations/colors/page";
import { TypographyDemos, usage as typographyDemosUsage } from "./foundations/typography/page";
import { SizeDemos } from "./foundations/sizes/page";
import { IconsPage } from "./foundations/icons/page";
import { StateDemos } from "./foundations/states/page";
import { ButtonDemos } from "./components/buttons/page";
import { SplitButtonPage } from "./components/split-button/page";
import { ColorPickerPage } from "./components/color-picker/page";
import { ButtonGroupDemos } from "./components/button-group/page";
import { SegmentedDemos } from "./components/segmented/page";
import { IconButtonDemos } from "./components/icon-button/page";
import { TextFields } from "./components/text-fields/page";
import { SelectionDemos } from "./components/selection/page";
import { SelectDemos } from "./components/select/page";
import { NumberDemos } from "./components/number-fields/page";
import { DateDemos } from "./components/date-picker/page";
import { DateTimePage } from "./components/datetime-picker/page";
import { TimePickerDemos } from "./components/time-picker/page";
import { EmptyStatePage } from "./components/empty-state/page";
import { TreeDemos } from "./components/tree/page";
import { TreeGridPage } from "./components/tree-grid/page";
import { TreeSelectPage } from "./components/tree-select/page";
import { LinkPage } from "./components/link/page";
import { TypographyPage } from "./components/typography/page";
import { TabsDemos } from "./components/tabs/page";
import { ProgressDemos } from "./components/progress/page";
import { SpinnerDemos } from "./components/spinner/page";
import { SkeletonDemos } from "./components/skeleton/page";
import { FileDemos } from "./components/file-upload/page";
import { CommandPalettePage } from "./components/command-palette/page";
import { SplitterPage } from "./components/splitter/page";
import { FilterBarPage } from "./components/filter-bar/page";
import { BadgeDemos } from "./components/badge/page";
import { AlertDemos } from "./components/alert/page";
import { AccordionDemos } from "./components/accordion/page";
import { DialogDemos } from "./components/dialog/page";
import { ToastDemos } from "./components/toast/page";
import { TablePage } from "./components/table/page";
import { TimelinePage } from "./components/timeline/page";
import { ChartsPage } from "./components/charts/page";
import { DataGridDemos } from "./components/data-grid/page";
import { ChipsPage } from "./components/chips/page";
import { ListDemos } from "./components/list/page";
import { DescriptionListPage } from "./components/description-list/page";
import { DividerDemos } from "./components/divider/page";
import { CodeBlockDemos } from "./components/code-block/page";
import { BoxDemos } from "./components/box/page";
import { GridDemos } from "./components/grid/page";
import { SliderDemos } from "./components/slider/page";
import { TooltipDemos } from "./components/tooltip/page";
import { MenuDemos } from "./components/dropdown-menu/page";
import { PopoverDemos } from "./components/popover/page";
import { DrawerDemos } from "./components/drawer/page";
import { ImageViewerPage } from "./components/image-viewer/page";
import { KanbanBoardPage } from "./components/kanban-board/page";
import { GanttChartPage } from "./components/gantt-chart/page";
import { TransferListPage } from "./components/transfer-list/page";
import { RichTextEditorPage } from "./components/rich-text-editor/page";
import { AvatarDemos } from "./components/avatar/page";
import { StepperDemos } from "./components/stepper/page";
import { CardDemos } from "./components/card/page";
import { PageHeaderDemos } from "./patterns/page-header/page";
import { LayoutPattern } from "./patterns/layout/page";
import { PatternsOverview } from "./patterns/overview/page";
import { ProjectListPattern } from "./patterns/project-list/page";
import { ProjectWorkflowPage } from "./patterns/project-workflow/page";
import { ProjectDetailPattern } from "./patterns/project-detail/page";
import { MasterDetailPattern } from "./patterns/master-detail/page";
import { BulkActionsPattern } from "./patterns/bulk-actions/page";
import { SaveFormPattern } from "./patterns/save-form/page";
import { DashboardPattern } from "./patterns/dashboard/page";
import { FilesPattern } from "./patterns/files/page";
import { PermissionsPattern } from "./patterns/permissions/page";
import { ProjectPlanningPage } from "./patterns/project-planning/page";
import { BasicFormPage } from "./patterns/form/basic/page";
import { ProjectFormPage } from "./patterns/form/project/page";
import { DataStatesPattern, usage as dataStatesPatternUsage } from "./patterns/data-states/page";
import { TemplatesPage } from "./templates/overview/page";
import { DashboardTemplate } from "./templates/dashboard/page";
import { MembersTemplate } from "./templates/members/page";
import { OrdersTemplate } from "./templates/orders/page";
import { PermissionsTemplate } from "./templates/permissions/page";
import { ContractsTemplate } from "./templates/contracts/page";
import { ApprovalsTemplate } from "./templates/approvals/page";
import { JobsTemplate } from "./templates/jobs/page";
import { ExcelImportTemplate } from "./templates/excel-import/page";
import { NotificationsTemplate } from "./templates/notifications/page";
import { AdvancedSearchTemplate } from "./templates/advanced-search/page";
import { CalendarTemplate } from "./templates/calendar/page";
import { SupportTemplate } from "./templates/support/page";
import { ReservationsTemplate } from "./templates/reservations/page";
import { SurveysTemplate } from "./templates/surveys/page";
import { QuotesTemplate } from "./templates/quotes/page";
import { InspectionsTemplate } from "./templates/inspections/page";
import { AttendanceTemplate } from "./templates/attendance/page";
import { SettlementTemplate } from "./templates/settlement/page";
import { BudgetTemplate } from "./templates/budget/page";
import { CmsTemplate } from "./templates/cms/page";
import { SalesTemplate } from "./templates/sales/page";
import { AuditTemplate } from "./templates/audit/page";
import { ProjectsTemplate } from "./templates/projects/page";
import { AssetsTemplate } from "./templates/assets/page";
import { SettingsTemplate } from "./templates/settings/page";

export const documentPages: Partial<Record<string, { Page: React.ComponentType; usage?: string; inlineUsage?: boolean }>> = {
  "overview": { Page: OverviewPage },
  "installation": { Page: InstallationPage },
  "customization": { Page: CustomizationPage },
  "foundations/colors": { Page: ColorDemos, usage: colorDemosUsage },
  "foundations/typography": { Page: TypographyDemos, usage: typographyDemosUsage },
  "foundations/spacing": { Page: SpacingDemos },
  "foundations/sizes": { Page: SizeDemos },
  "foundations/border-radius": { Page: BorderRadiusDemos },
  "foundations/elevation": { Page: ElevationDemos },
  "foundations/motion": { Page: MotionDemos },
  "foundations/icons": { Page: IconsPage },
  "foundations/states": { Page: StateDemos },
  "foundations/tokens": { Page: DesignTokensDemos },
  "components/buttons": { Page: ButtonDemos },
  "components/button-group": { Page: ButtonGroupDemos },
  "components/segmented": { Page: SegmentedDemos },
  "components/icon-button": { Page: IconButtonDemos },
  "components/split-button": { Page: SplitButtonPage },
  "components/link": { Page: LinkPage },
  "components/text-fields": { Page: TextFields },
  "components/selection": { Page: SelectionDemos },
  "components/select": { Page: SelectDemos, inlineUsage: true },
  "components/number-fields": { Page: NumberDemos, inlineUsage: true },
  "components/color-picker": { Page: ColorPickerPage },
  "components/date-picker": { Page: DateDemos, inlineUsage: true },
  "components/datetime-picker": { Page: DateTimePage },
  "components/time-picker": { Page: TimePickerDemos },
  "components/tree": { Page: TreeDemos },
  "components/tree-grid": { Page: TreeGridPage },
  "components/tree-select": { Page: TreeSelectPage },
  "components/typography": { Page: TypographyPage },
  "components/tabs": { Page: TabsDemos },
  "components/progress": { Page: ProgressDemos },
  "components/spinner": { Page: SpinnerDemos },
  "components/skeleton": { Page: SkeletonDemos },
  "components/file-upload": { Page: FileDemos },
  "components/command-palette": { Page: CommandPalettePage },
  "components/splitter": { Page: SplitterPage },
  "components/filter-bar": { Page: FilterBarPage },
  "components/badge": { Page: BadgeDemos },
  "components/alert": { Page: AlertDemos },
  "components/accordion": { Page: AccordionDemos },
  "components/dialog": { Page: DialogDemos },
  "components/toast": { Page: ToastDemos },
  "components/table": { Page: TablePage, inlineUsage: true },
  "components/timeline": { Page: TimelinePage },
  "components/charts": { Page: ChartsPage },
  "components/data-grid": { Page: DataGridDemos },
  "components/chips": { Page: ChipsPage, inlineUsage: true },
  "components/list": { Page: ListDemos },
  "components/description-list": { Page: DescriptionListPage },
  "components/divider": { Page: DividerDemos },
  "components/code-block": { Page: CodeBlockDemos },
  "components/box": { Page: BoxDemos, inlineUsage: true },
  "components/grid": { Page: GridDemos },
  "components/slider": { Page: SliderDemos },
  "components/tooltip": { Page: TooltipDemos },
  "components/dropdown-menu": { Page: MenuDemos },
  "components/empty-state": { Page: EmptyStatePage },
  "components/popover": { Page: PopoverDemos },
  "components/drawer": { Page: DrawerDemos },
  "components/image-viewer": { Page: ImageViewerPage },
  "components/kanban-board": { Page: KanbanBoardPage },
  "components/gantt-chart": { Page: GanttChartPage },
  "components/transfer-list": { Page: TransferListPage },
  "components/rich-text-editor": { Page: RichTextEditorPage },
  "components/avatar": { Page: AvatarDemos },
  "components/stepper": { Page: StepperDemos },
  "components/card": { Page: CardDemos },
  "patterns/overview": { Page: PatternsOverview },
  "patterns/project-list": { Page: ProjectListPattern },
  "patterns/project-workflow": { Page: ProjectWorkflowPage },
  "patterns/project-detail": { Page: ProjectDetailPattern },
  "patterns/master-detail": { Page: MasterDetailPattern },
  "patterns/bulk-actions": { Page: BulkActionsPattern },
  "patterns/save-form": { Page: SaveFormPattern },
  "patterns/dashboard": { Page: DashboardPattern },
  "patterns/files": { Page: FilesPattern },
  "patterns/permissions": { Page: PermissionsPattern },
  "patterns/project-planning": { Page: ProjectPlanningPage },
  "patterns/page-header": { Page: PageHeaderDemos },
  "patterns/layout": { Page: LayoutPattern },
  "patterns/form/basic": { Page: BasicFormPage, inlineUsage: true },
  "patterns/form/project": { Page: ProjectFormPage, inlineUsage: true },
  "patterns/data-states": { Page: DataStatesPattern, usage: dataStatesPatternUsage },
  "templates": { Page: TemplatesPage },
  "templates/dashboard": { Page: DashboardTemplate },
  "templates/members": { Page: MembersTemplate },
  "templates/orders": { Page: OrdersTemplate },
  "templates/permissions": { Page: PermissionsTemplate },
  "templates/contracts": { Page: ContractsTemplate },
  "templates/approvals": { Page: ApprovalsTemplate },
  "templates/jobs": { Page: JobsTemplate },
  "templates/excel-import": { Page: ExcelImportTemplate },
  "templates/notifications": { Page: NotificationsTemplate },
  "templates/advanced-search": { Page: AdvancedSearchTemplate },
  "templates/calendar": { Page: CalendarTemplate },
  "templates/support": { Page: SupportTemplate },
  "templates/reservations": { Page: ReservationsTemplate },
  "templates/surveys": { Page: SurveysTemplate },
  "templates/quotes": { Page: QuotesTemplate },
  "templates/inspections": { Page: InspectionsTemplate },
  "templates/attendance": { Page: AttendanceTemplate },
  "templates/settlement": { Page: SettlementTemplate },
  "templates/budget": { Page: BudgetTemplate },
  "templates/cms": { Page: CmsTemplate },
  "templates/sales": { Page: SalesTemplate },
  "templates/audit": { Page: AuditTemplate },
  "templates/projects": { Page: ProjectsTemplate },
  "templates/assets": { Page: AssetsTemplate },
  "templates/settings": { Page: SettingsTemplate },
};
