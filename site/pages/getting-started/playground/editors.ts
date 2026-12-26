import type * as React from "react";
import routes from "../../../dist/routes.json";
import { normalizeDocumentSearch, searchDocuments } from "../../../document-search";
import { AlertPlaygroundDemos } from "../../components/alert/playground-demo";
import { BadgePlaygroundDemos } from "../../components/badge/playground-demo";
import { ButtonPlaygroundDemos } from "../../components/buttons/playground-demo";
import {
  BarChartPlaygroundDemos,
  LineChartPlaygroundDemos,
  PieChartPlaygroundDemos,
  ProportionBarPlaygroundDemos,
  SparklinePlaygroundDemos,
} from "../../components/charts/playground-demo";
import { ChipPlaygroundDemos } from "../../components/chips/playground-demo";
import { DataGridPlaygroundDemos } from "../../components/data-grid/playground-demo";
import { DatePickerPlaygroundDemos, DateRangePickerPlaygroundDemos } from "../../components/date-picker/playground-demo";
import { DescriptionListPlaygroundDemos } from "../../components/description-list/playground-demo";
import { DialogPlaygroundDemos } from "../../components/dialog/playground-demo";
import { DrawerPlaygroundDemos } from "../../components/drawer/playground-demo";
import { FilterBarPlaygroundDemos } from "../../components/filter-bar/playground-demo";
import { IconButtonPlaygroundDemos } from "../../components/icon-button/playground-demo";
import { LinkPlaygroundDemos } from "../../components/link/playground-demo";
import { NumberFieldPlaygroundDemos } from "../../components/number-fields/playground-demo";
import { MultiSelectPlaygroundDemos, SelectPlaygroundDemos } from "../../components/select/playground-demo";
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
  "components/filter-bar": { FilterBar: FilterBarPlaygroundDemos },
  "components/number-fields": { NumberField: NumberFieldPlaygroundDemos },
  "components/select": { Select: SelectPlaygroundDemos, MultiSelect: MultiSelectPlaygroundDemos },
  "components/text-fields": { TextField: TextFieldPlaygroundDemos, TextArea: TextAreaPlaygroundDemos },
  "components/buttons": { Button: ButtonPlaygroundDemos },
  "components/icon-button": { IconButton: IconButtonPlaygroundDemos },
  "components/link": { Link: LinkPlaygroundDemos },
  "components/badge": { Badge: BadgePlaygroundDemos },
  "components/charts": {
    BarChart: BarChartPlaygroundDemos,
    LineChart: LineChartPlaygroundDemos,
    PieChart: PieChartPlaygroundDemos,
    ProportionBar: ProportionBarPlaygroundDemos,
    Sparkline: SparklinePlaygroundDemos,
  },
  "components/chips": { Chip: ChipPlaygroundDemos },
  "components/data-grid": { DataGrid: DataGridPlaygroundDemos },
  "components/description-list": { DescriptionList: DescriptionListPlaygroundDemos },
  "components/typography": { Heading: HeadingPlaygroundDemos, Text: TextPlaygroundDemos, Caption: CaptionPlaygroundDemos },
  "components/table": { Table: TablePlaygroundDemos },
  "components/tree-grid": { TreeGrid: TreeGridPlaygroundDemos },
  "components/alert": { Alert: AlertPlaygroundDemos },
  "components/spinner": { Spinner: SpinnerPlaygroundDemos },
  "components/dialog": { Dialog: DialogPlaygroundDemos },
  "components/drawer": { Drawer: DrawerPlaygroundDemos },
  "components/tabs": { Tabs: TabsPlaygroundDemos },
};

/**
 * Korean words of routes.json searchTerms that mean one editor of a document with several, so
 * Enter on 라디오 opens Radio, not the first editor of the document. They only order the results.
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
  Text: "텍스트 문단",
  Caption: "캡션",
};

export type PlaygroundEditor = {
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
    id: sectionId(name), name, group: group.split(" / ").pop()!, route, Demo,
  })));

/** The editor a section address names, with or without the heading's -title. */
export const findEditor = (section?: string) =>
  playgroundEditors.find(({ id }) => id === section?.replace(/-title$/, ""));

/**
 * Editors whose name contains the query, or else those whose document the site search finds.
 * The first is the closest match, which Enter opens.
 */
export function searchEditors(query: string): readonly PlaygroundEditor[] {
  const needle = normalizeDocumentSearch(query.trim());
  if (!needle) return playgroundEditors;
  const named = playgroundEditors.filter(({ name }) => normalizeDocumentSearch(name).includes(needle));
  // An exact name comes first, so Enter opens Select before MultiSelect.
  if (named.length) return named.sort((a, b) => Number(b.name.toLowerCase() === needle) - Number(a.name.toLowerCase() === needle));
  const found = new Set(searchDocuments(routes, query).map(({ route }) => route));
  const meant = ({ name }: PlaygroundEditor) => Number(!!words[name]?.split(" ").some((word) => word.startsWith(needle)));
  return playgroundEditors.filter(({ route }) => found.has(route)).sort((a, b) => meant(b) - meant(a));
}
