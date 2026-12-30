/**
 * Sections for public components without a props editor. Their exact name opens the section from
 * the playground instead of an editor of a similar component. A document named after its component,
 * such as Toast, needs no entry: editors.ts takes it from the title in routes.json. A section is
 * written as in the document search, so the id of a heading keeps its number.
 * playground-editors.test.mjs compares the names with the package exports and the sections with
 * the documents.
 */
const examples: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "components/selection": { CheckboxGroup: "selection-group", RadioGroup: "selection-group" },
  "components/datetime-picker": { DateTimeRangePicker: "doc-components-datetime-picker-section-3" },
  "components/slider": { Slides: "doc-components-slider-section-4-2" },
  "components/buttons": { ButtonLink: "button-link" },
  "components/badge": { BadgeAnchor: "badge-anchor" },
  "components/charts": { ChartMarker: "charts-colors", WaterfallChart: "charts-waterfall", GaugeChart: "charts-gauge" },
  "components/list": { SelectableList: "doc-components-list-section-2" },
  "components/table": { Pagination: "pagination-jump" },
  "components/progress": {
    CircleProgress: "doc-components-progress-section-6-2",
    SegmentedProgress: "doc-components-progress-section-6-2",
  },
  "components/spinner": {
    RingSpinner: "spinner-shape-options",
    DualRingSpinner: "spinner-shape-options",
    DotsSpinner: "spinner-shape-options",
    BarsSpinner: "spinner-shape-options",
  },
  "patterns/data-states": { DataState: "data-state-component" },
  installation: { LocaleProvider: "installation-providers" },
};

/** Parts used inside another component. Only their own name finds them, so Table does not list every row and cell. */
const parts: typeof examples = {
  "components/accordion": { AccordionItem: "accordion-api" },
  "components/alert": { AlertTitle: "alert-api", AlertDescription: "alert-api" },
  "components/card": { CardTitle: "card-api", CardDescription: "card-api", CardFooter: "card-api", CardLabel: "card-api" },
  "components/code-block": { CodeBlockHighlightContext: "code-block-highlight" },
  "components/data-grid": { DataGridCellEditor: "data-grid-cell-editors" },
  "components/description-list": { DescriptionListItem: "description-list-api" },
  "components/dialog": { DialogTitle: "dialog-api", DialogContent: "dialog-api", DialogActions: "dialog-api" },
  "components/drawer": { DrawerTitle: "drawer-api", DrawerContent: "drawer-api", DrawerActions: "drawer-api" },
  "components/dropdown-menu": { DropdownMenuItem: "dropdown-menu-api", DropdownMenuLink: "dropdown-menu-link", DropdownMenuDivider: "dropdown-menu-api" },
  "components/list": { ListItem: "list-api", SelectableListItem: "list-api" },
  "components/slider": { SlideTitle: "slider-api", SlideDescription: "slider-api" },
  "components/table": {
    TableContainer: "table-api", TableHeader: "table-api", TableBody: "table-api", TableFooter: "table-api",
    TableRow: "table-api", TableHeaderCell: "table-api", TableCell: "table-api",
  },
  "components/toast": { ToastProvider: "toast-api" },
};

export type PlaygroundDocument = { kind: "document"; name: string; route: string; section?: string; part: boolean };

const entries = (source: typeof examples, part: boolean) => Object.entries(source).flatMap(([route, names]) =>
  Object.entries(names).map(([name, section]): PlaygroundDocument => ({ kind: "document", name, route, section, part })));

export const documentSections: readonly PlaygroundDocument[] = [...entries(examples, false), ...entries(parts, true)];
