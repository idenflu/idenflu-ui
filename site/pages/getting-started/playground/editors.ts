import type * as React from "react";
import routes from "../../../dist/routes.json";
import { normalizeDocumentSearch, searchDocuments } from "../../../document-search";
import { documentSections, type PlaygroundDocument } from "./documents";
import { AlertPlaygroundDemos } from "../../components/alert/playground-demo";
import { BadgePlaygroundDemos } from "../../components/badge/playground-demo";
import { ButtonPlaygroundDemos } from "../../components/buttons/playground-demo";
import {
  BarChartPlaygroundDemos,
  ComboChartPlaygroundDemos,
  LineChartPlaygroundDemos,
  PieChartPlaygroundDemos,
  ProportionBarPlaygroundDemos,
  SparklinePlaygroundDemos,
} from "../../components/charts/playground-demo";
import { ChipPlaygroundDemos } from "../../components/chips/playground-demo";
import { DataGridPlaygroundDemos } from "../../components/data-grid/playground-demo";
import { DatePickerPlaygroundDemos, DateRangePickerPlaygroundDemos } from "../../components/date-picker/playground-demo";
import { DescriptionListPlaygroundDemos } from "../../components/description-list/playground-demo";
import { ConfirmDialogPlaygroundDemos, DialogPlaygroundDemos } from "../../components/dialog/playground-demo";
import { DrawerPlaygroundDemos } from "../../components/drawer/playground-demo";
import { FileUploadPlaygroundDemos } from "../../components/file-upload/playground-demo";
import { FilterBarPlaygroundDemos } from "../../components/filter-bar/playground-demo";
import { GanttChartPlaygroundDemos } from "../../components/gantt-chart/playground-demo";
import { IconButtonPlaygroundDemos } from "../../components/icon-button/playground-demo";
import { KanbanBoardPlaygroundDemos } from "../../components/kanban-board/playground-demo";
import { LinkPlaygroundDemos } from "../../components/link/playground-demo";
import { NumberFieldPlaygroundDemos } from "../../components/number-fields/playground-demo";
import { MultiSelectPlaygroundDemos, SearchSelectPlaygroundDemos, SelectPlaygroundDemos } from "../../components/select/playground-demo";
import { CheckboxPlaygroundDemos, RadioPlaygroundDemos, SwitchPlaygroundDemos } from "../../components/selection/playground-demo";
import { SpinnerPlaygroundDemos } from "../../components/spinner/playground-demo";
import { TablePlaygroundDemos } from "../../components/table/playground-demo";
import { TabsPlaygroundDemos } from "../../components/tabs/playground-demo";
import { TextAreaPlaygroundDemos, TextFieldPlaygroundDemos } from "../../components/text-fields/playground-demo";
import { TreeGridPlaygroundDemos } from "../../components/tree-grid/playground-demo";
import { CaptionPlaygroundDemos, HeadingPlaygroundDemos, TextPlaygroundDemos } from "../../components/typography/playground-demo";

/**
 * The props editors of the component documents, by document and component name. Each entry renders
 * the same section the document shows, so its props, preview, code and shared settings have one
 * source. The order of documents and their groups come from routes.json.
 */
const demos: Readonly<Record<string, Readonly<Record<string, React.ComponentType>>>> = {
  "components/selection": { Checkbox: CheckboxPlaygroundDemos, Radio: RadioPlaygroundDemos, Switch: SwitchPlaygroundDemos },
  "components/date-picker": { DatePicker: DatePickerPlaygroundDemos, DateRangePicker: DateRangePickerPlaygroundDemos },
  "components/file-upload": { FileUpload: FileUploadPlaygroundDemos },
  "components/filter-bar": { FilterBar: FilterBarPlaygroundDemos },
  "components/number-fields": { NumberField: NumberFieldPlaygroundDemos },
  "components/select": { Select: SelectPlaygroundDemos, SearchSelect: SearchSelectPlaygroundDemos, MultiSelect: MultiSelectPlaygroundDemos },
  "components/text-fields": { TextField: TextFieldPlaygroundDemos, TextArea: TextAreaPlaygroundDemos },
  "components/buttons": { Button: ButtonPlaygroundDemos },
  "components/icon-button": { IconButton: IconButtonPlaygroundDemos },
  "components/link": { Link: LinkPlaygroundDemos },
  "components/badge": { Badge: BadgePlaygroundDemos },
  "components/charts": {
    BarChart: BarChartPlaygroundDemos,
    LineChart: LineChartPlaygroundDemos,
    ComboChart: ComboChartPlaygroundDemos,
    PieChart: PieChartPlaygroundDemos,
    ProportionBar: ProportionBarPlaygroundDemos,
    Sparkline: SparklinePlaygroundDemos,
  },
  "components/chips": { Chip: ChipPlaygroundDemos },
  "components/data-grid": { DataGrid: DataGridPlaygroundDemos },
  "components/description-list": { DescriptionList: DescriptionListPlaygroundDemos },
  "components/gantt-chart": { GanttChart: GanttChartPlaygroundDemos },
  "components/kanban-board": { KanbanBoard: KanbanBoardPlaygroundDemos },
  "components/typography": { Heading: HeadingPlaygroundDemos, Text: TextPlaygroundDemos, Caption: CaptionPlaygroundDemos },
  "components/table": { Table: TablePlaygroundDemos },
  "components/tree-grid": { TreeGrid: TreeGridPlaygroundDemos },
  "components/alert": { Alert: AlertPlaygroundDemos },
  "components/spinner": { Spinner: SpinnerPlaygroundDemos },
  "components/dialog": { Dialog: DialogPlaygroundDemos, ConfirmDialog: ConfirmDialogPlaygroundDemos },
  "components/drawer": { Drawer: DrawerPlaygroundDemos },
  "components/tabs": { Tabs: TabsPlaygroundDemos },
};

/**
 * Korean words that mean one component, where its document covers several or starts with other
 * words. Enter on 라디오 opens Radio, not the first editor of the document.
 */
const words: Readonly<Record<string, string>> = {
  Radio: "라디오",
  Switch: "스위치 토글",
  DateRangePicker: "기간",
  MultiSelect: "멀티 복수",
  LineChart: "꺾은선",
  PieChart: "파이 도넛 원형",
  ProportionBar: "비율 구성비",
  Sparkline: "스파크라인",
  ComboChart: "복합차트 콤보차트 혼합차트",
  WaterfallChart: "폭포차트 증감 소계",
  GaugeChart: "게이지 목표 부하율",
  ConfirmDialog: "확인창 삭제확인",
  SearchSelect: "서버검색",
  Text: "텍스트 문단",
  Caption: "캡션",
  Pagination: "페이지네이션",
  Slides: "슬라이드 캐러셀",
  Card: "카드",
  DataGrid: "그리드",
  GanttChart: "간트 간트차트",
  KanbanBoard: "칸반 칸반보드",
  DataState: "데이터상태",
};

export type PlaygroundEditor = {
  kind: "editor";
  /** Section id, the same in the document and here: text-field-playground. */
  id: string;
  name: string;
  /** Purpose in the document menu, such as 입력. */
  group: string;
  route: string;
  Demo: React.ComponentType;
};

const sectionId = (name: string) => `${name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}-playground`;

export const playgroundEditors: readonly PlaygroundEditor[] = routes.flatMap(({ route, group }) =>
  Object.entries(demos[route] ?? {}).map(([name, Demo]) => ({
    kind: "editor" as const, id: sectionId(name), name, group: group.split(" / ").pop()!, route, Demo,
  })));

/** The editor a section address names, with or without the heading's -title. */
export const findEditor = (section?: string) =>
  playgroundEditors.find(({ id }) => id === section?.replace(/-title$/, ""));

/** Documents named after their component, and the sections of the other components without an editor. */
export const playgroundDocuments: readonly PlaygroundDocument[] = [
  ...routes
    .filter(({ route, group }) => group.startsWith("Components / ") && !demos[route])
    .flatMap(({ route, title }) => title.split(" · ").map((name): PlaygroundDocument => ({ kind: "document", name, route, part: false })))
    .filter(({ name }) => !documentSections.some((item) => item.name === name)),
  ...documentSections,
];

export type PlaygroundResult = PlaygroundEditor | PlaygroundDocument;

const routeOf = new Map(routes.map((item) => [item.route, item]));
/** Title of the document a result is in, such as Dialog for DialogTitle. */
export const documentTitle = (route: string) => routeOf.get(route)?.title ?? route;

/** From the start of a word, so table finds TableRow and not SelectableList. */
const startsAWord = (name: string, needle: string) =>
  [...name.matchAll(/[A-Z]/g)].some(({ index }) => name.slice(index).toLowerCase().startsWith(needle));

/** 2 a Korean name of the component itself, 1 the name its document starts with, 0 a word in the document. */
function closeness({ name, route }: PlaygroundResult, needle: string) {
  if (words[name]?.split(" ").some((word) => word.startsWith(needle))) return 2;
  return normalizeDocumentSearch(routeOf.get(route)?.searchTerms ?? "").startsWith(needle) ? 1 : 0;
}

/**
 * Components whose name contains the query, or else those whose document the site search finds.
 * The first is the closest match, which Enter opens: an exact name, then an editor. A component
 * without an editor leads to its document, never to the editor of a similar one.
 */
export function searchPlayground(query: string): readonly PlaygroundResult[] {
  const needle = normalizeDocumentSearch(query.trim());
  if (!needle) return playgroundEditors;
  const all: readonly PlaygroundResult[] = [...playgroundEditors, ...playgroundDocuments];
  const isPart = (item: PlaygroundResult) => item.kind === "document" && item.part;
  const exact = all.find(({ name }) => normalizeDocumentSearch(name) === needle);
  const containing = all.filter((item) => item !== exact
    && (item.kind === "editor" ? normalizeDocumentSearch(item.name).includes(needle) : startsAWord(item.name, needle)));
  const named = containing.filter((item) => !isPart(item));
  if (exact) return [exact, ...named];
  if (containing.length) return named.length ? named : containing;

  const found = new Set(searchDocuments(routes, query).map(({ route }) => route));
  const rank = (item: PlaygroundResult) => closeness(item, needle);
  const editors = playgroundEditors.filter((item) => found.has(item.route) || rank(item) === 2)
    .sort((a, b) => Number(rank(b) === 2) - Number(rank(a) === 2));
  // A document is listed once, for the component it is about, and not beside its own editor.
  const documents = playgroundDocuments
    .filter((item) => !item.part && (rank(item) === 2 || (!item.section && found.has(item.route) && !demos[item.route])))
    .sort((a, b) => rank(b) - rank(a));
  // 토스트 opens the Toast document although the editor of another component mentions it.
  const best = (items: readonly PlaygroundResult[]) => Math.max(-1, ...items.map(rank));
  return best(documents) > best(editors) ? [...documents, ...editors] : [...editors, ...documents];
}
