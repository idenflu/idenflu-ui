/*
 * Reads site/dist/token-usages.json, which site/scripts/token-usages.mjs
 * builds from the package CSS. This module only shapes that data for the token detail; it never
 * reads CSS or the DOM, and it imports types only so Node tests can load it on its own.
 */

/** direct: the property reads the token. alias: through package custom properties. fallback: after a value that comes first. */
export type UsageKind = "direct" | "alias" | "fallback";
/** What a value that comes before the token is, following undeclaredTokens in check-styles.mjs. */
export type HookKind = "public" | "runtime" | "compatibility" | "token" | "package" | "undeclared";
export type UsageSite = { file: number; line: number; end?: number; selector: string; when?: string[] };
export type UsageRead = {
  component: string;
  property: string;
  kind: UsageKind;
  /** Package custom properties the value passes through, in order. */
  via: string[];
  /** Custom properties that win over the token when they are set. */
  overrides: string[];
  /** Declarations that read the token and pass it on. */
  from: number[];
  /** Declarations between those and the reading property. */
  through: number[];
  /** Declarations whose property uses the value. */
  at: number[];
};
export type UsageCycle = { names: string[]; sites: number[] };
export type TokenUsageIndex = {
  schemaVersion: number;
  source: string;
  sourceRoot: string;
  files: string[];
  sites: UsageSite[];
  hooks: Record<string, HookKind>;
  tokens: Record<string, { reads: UsageRead[]; cycles?: UsageCycle[] }>;
};

export const sourceRepository = "https://github.com/idenflu/idenflu-ui/blob/";
export const sharedComponent = "Shared";

/**
 * The document with examples for each component class prefix in the index, such as idsButtonGroup-*.
 * token-relations.test.mjs fails when the index has a prefix that is missing here.
 */
export const componentDocuments: Readonly<Record<string, string>> = {
  Accordion: "components/accordion",
  Alert: "components/alert",
  Avatar: "components/avatar",
  Badge: "components/badge",
  BadgeAnchor: "components/badge",
  BarChart: "components/charts",
  Box: "components/box",
  Button: "components/buttons",
  ButtonGroup: "components/button-group",
  Caption: "components/typography",
  Card: "components/card",
  Chart: "components/charts",
  Chip: "components/chips",
  CircleProgress: "components/progress",
  CodeBlock: "components/code-block",
  ColorPicker: "components/color-picker",
  ComboChart: "components/charts",
  CommandPalette: "components/command-palette",
  ConfirmDialog: "components/dialog",
  DataGrid: "components/data-grid",
  DataState: "patterns/data-states",
  DatePicker: "components/date-picker",
  DateTimePicker: "components/datetime-picker",
  DescriptionList: "components/description-list",
  Dialog: "components/dialog",
  Divider: "components/divider",
  Drawer: "components/drawer",
  DropdownMenu: "components/dropdown-menu",
  EmptyState: "components/empty-state",
  Field: "components/text-fields",
  FileUpload: "components/file-upload",
  FilterBar: "components/filter-bar",
  GanttChart: "components/gantt-chart",
  GaugeChart: "components/charts",
  Grid: "components/grid",
  Heading: "components/typography",
  Icon: "foundations/icons",
  IconButton: "components/icon-button",
  ImageViewer: "components/image-viewer",
  KanbanBoard: "components/kanban-board",
  LineChart: "components/charts",
  Link: "components/link",
  List: "components/list",
  NumberField: "components/number-fields",
  Pagination: "components/table",
  PieChart: "components/charts",
  Popover: "components/popover",
  Progress: "components/progress",
  ProportionBar: "components/charts",
  RichTextEditor: "components/rich-text-editor",
  Segmented: "components/segmented",
  SegmentedProgress: "components/progress",
  Select: "components/select",
  SelectableList: "components/list",
  Selection: "components/selection",
  SelectionGroup: "components/selection",
  Skeleton: "components/skeleton",
  Slider: "components/slider",
  Slides: "components/slider",
  Sparkline: "components/charts",
  Spinner: "components/spinner",
  SplitButton: "components/split-button",
  Splitter: "components/splitter",
  Stepper: "components/stepper",
  Table: "components/table",
  Tabs: "components/tabs",
  Text: "components/typography",
  TextArea: "components/text-fields",
  TimePicker: "components/time-picker",
  Timeline: "components/timeline",
  Toast: "components/toast",
  ToastRegion: "components/toast",
  Tooltip: "components/tooltip",
  TransferList: "components/transfer-list",
  Tree: "components/tree",
  TreeGrid: "components/tree-grid",
  TreeSelect: "components/tree-select",
  Typography: "components/typography",
  WaterfallChart: "components/charts",
};

/**
 * Class prefixes several components share. They are not public components, so they are named for
 * what they style and never shown as something to import.
 */
export const sharedParts: Readonly<Record<string, string>> = {
  [sharedComponent]: "공통 스타일",
  Chart: "차트 공통",
  Field: "입력 필드 공통",
  Selection: "Checkbox · Radio · Switch",
  SelectionGroup: "CheckboxGroup · RadioGroup",
  ToastRegion: "Toast 영역",
  Typography: "글자 색 공통",
};

export const componentLabel = (component: string) => sharedParts[component] ?? component;

export type ResolvedSite = {
  file: string;
  line: number;
  end: number;
  selector: string;
  when: string[];
  href: string;
  /** file.css:12 or file.css:12-15 */
  label: string;
};
export type ResolvedOverride = { name: string; kind: HookKind };
export type ResolvedRead = {
  component: string;
  property: string;
  kind: UsageKind;
  via: string[];
  overrides: ResolvedOverride[];
  from: ResolvedSite[];
  through: ResolvedSite[];
  at: ResolvedSite[];
  /** A value the component writes while it runs comes first, such as Grid's breakpoint gaps. */
  runtime: boolean;
  /** The path ends where a component sets another token, such as --ids-text-on-color. */
  tokenOverride: boolean;
};
export type ComponentUsage = { component: string; label: string; route: string | null; reads: ResolvedRead[] };
export type ResolvedCycle = { names: string[]; sites: ResolvedSite[] };
export type TokenUsage =
  | { status: "unindexed" }
  | { status: "unused"; cycles: ResolvedCycle[] }
  | { status: "used"; components: ComponentUsage[]; cycles: ResolvedCycle[] };

/** A site with its source link at the given revision, such as a commit or main. */
export function resolveSite(index: TokenUsageIndex, position: number, revision = "main"): ResolvedSite | null {
  const site = index.sites[position];
  const file = site ? index.files[site.file] : undefined;
  if (!site || file === undefined) return null;
  const end = Math.max(site.end ?? site.line, site.line);
  const lines = end > site.line ? `${site.line}-${end}` : `${site.line}`;
  const path = `${index.sourceRoot}${file}`;
  const anchor = end > site.line ? `L${site.line}-L${end}` : `L${site.line}`;
  return {
    file: path,
    line: site.line,
    end,
    selector: site.selector,
    when: site.when ?? [],
    href: `${sourceRepository}${revision}/${path}#${anchor}`,
    label: `${file.split("/").pop()}:${lines}`,
  };
}

const byComponent = (left: ComponentUsage, right: ComponentUsage) =>
  Number(left.component in sharedParts) - Number(right.component in sharedParts) ||
  left.label.localeCompare(right.label, "en");

/** Where the package CSS reads a token, grouped by component. */
export function tokenUsage(index: TokenUsageIndex, name: string, revision = "main"): TokenUsage {
  const usage = index.tokens[name];
  if (!usage) return { status: "unindexed" };
  const sites = (positions: readonly number[]) => positions.flatMap(position => resolveSite(index, position, revision) ?? []);
  const cycles = (usage.cycles ?? []).map(cycle => ({ names: cycle.names, sites: sites(cycle.sites) }));
  if (!usage.reads.length) return { status: "unused", cycles };
  const groups = new Map<string, ComponentUsage>();
  for (const read of usage.reads) {
    const overrides = read.overrides.map(override => ({ name: override, kind: index.hooks[override] ?? "undeclared" }));
    let group = groups.get(read.component);
    if (!group) {
      group = { component: read.component, label: componentLabel(read.component), route: componentDocuments[read.component] ?? null, reads: [] };
      groups.set(read.component, group);
    }
    group.reads.push({
      component: read.component,
      property: read.property,
      kind: read.kind,
      via: read.via,
      overrides,
      from: sites(read.from),
      through: sites(read.through),
      at: sites(read.at),
      runtime: overrides.some(override => override.kind === "runtime"),
      tokenOverride: read.property.startsWith("--"),
    });
  }
  return { status: "used", components: [...groups.values()].sort(byComponent), cycles };
}
