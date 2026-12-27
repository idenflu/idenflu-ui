import { linksBefore, taskNumbers, type GanttExportSource } from "./gantt-export";
import type { TaskPlan } from "./gantt-model";

/** Excel counts days from 1899-12-30. Its calendar is wrong before March 1900 and ends with 9999. */
const epoch = 25569, firstSerial = 61, lastSerial = 2958465;
const maxRows = 1_048_576;
/** Levels that Excel can fold, and the deepest indent worth its width. */
const maxOutline = 7, maxIndent = 10;

/** Positions in `styles`. The names of level 1 and those of the parents start at `name` and `parent`. */
const style = { text: 0, header: 1, date: 2, percent: 3, number: 4, name: 5, parent: 5 + maxIndent };

type Cell = { value: string | number; style: number } | null;
interface Column {
  header: string;
  width: number;
  cell: (plan: TaskPlan, at: number) => Cell;
}

const words = (value: string | null | undefined | false, kind = style.text): Cell => (value ? { value, style: kind } : null);
const dayCell = (day: number | null): Cell => {
  if (day === null) return null;
  const serial = day + epoch;
  return serial >= firstSerial && serial <= lastSerial
    ? { value: serial, style: style.date } : words(new Date(day * 86_400_000).toISOString().slice(0, 10));
};

const stylesXml = ({ spreadsheetNamespace, xmlDeclaration }: GanttExportSource["tools"]) => {
  const format = (font: number, number: number, alignment: string, fill = 0) =>
    `<xf numFmtId="${number}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="top" ${alignment}/></xf>`;
  const names = (font: number) => Array.from({ length: maxIndent }, (_, indent) => format(font, 0, `horizontal="left" indent="${indent}" wrapText="1"`));
  const formats = [
    format(0, 0, 'wrapText="1"'), format(1, 0, 'wrapText="1"', 2), format(0, 164, 'horizontal="left"'),
    format(0, 9, 'horizontal="right"'), format(0, 1, 'horizontal="right"'), ...names(0), ...names(1),
  ];
  const font = (bold: string) => `<font>${bold}<sz val="11"/><name val="Calibri"/></font>`;
  return `${xmlDeclaration}<styleSheet xmlns="${spreadsheetNamespace}"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/></numFmts>`
    + `<fonts count="2">${font("")}${font("<b/>")}</fonts>`
    + `<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF0F1F3"/><bgColor indexed="64"/></patternFill></fill></fills>`
    + `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>`
    + `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>`
    + `<cellXfs count="${formats.length}">${formats.join("")}</cellXfs>`
    + `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
};

/** Excel refuses some characters, a quote at either end and more than 31 characters. */
const sheetNameOf = (label: string, fallback: string) =>
  [...label.replace(/[\\/*?:[\]\u0000-\u001f\ufffe\uffff]/g, " ").replace(/[\ud800-\udfff]/g, "").replace(/\s+/g, " ")]
    .slice(0, 31).join("").replace(/^['\s]+|['\s]+$/g, "") || fallback;

/** One row for every task, also inside collapsed parents and outside the shown period. */
export function ganttXlsx({ label, plans, links, calendar, critical, issues, showBaseline, text, texts, tools }: GanttExportSource): Uint8Array {
  const { columnName, isSummary, maxTextLength, parseDay, spreadsheetNamespace, spreadsheetText, workbookFile, xmlDeclaration } = tools;
  if (plans.length >= maxRows) throw new RangeError("Excel은 헤더를 포함해 최대 1,048,576개의 행을 지원합니다.");
  /** A date that the chart cannot draw stays in the file as it was given. */
  const givenDay = (value: string | null | undefined) => {
    const day = parseDay(value);
    return day === null ? words(value) : dayCell(day);
  };
  const cellXml = (reference: string, cell: Cell) => {
    if (!cell) return "";
    const { value, style: kind } = cell, start = `<c r="${reference}" s="${kind}"`;
    // Inline text never becomes a formula, whatever a task is called.
    return typeof value === "number" ? `${start}><v>${value}</v></c>`
      : `${start} t="inlineStr"><is><t xml:space="preserve">${spreadsheetText(value.slice(0, maxTextLength))}</t></is></c>`;
  };
  const numbers = taskNumbers(plans), before = linksBefore(links);
  const problems = plans.map((plan, at) => [plan.issue && plan.issue !== "unscheduled" ? text[plan.issue] : "", ...(issues.get(at) ?? [])].filter(Boolean).join("\n"));
  const columns: Column[] = [
    { header: text.wbs, width: 10, cell: (_, at) => words(numbers[at]) },
    { header: text.task, width: 36, cell: (plan) => words(plan.task.name, (isSummary(plan) ? style.parent : style.name) + Math.min(plan.level, maxIndent) - 1) },
    { header: text.taskType, width: 12, cell: (plan) => words(isSummary(plan) ? text.summaryTask : plan.milestone ? text.milestone : text.task) },
    { header: text.startDate, width: 13, cell: (plan) => (plan.issue ? givenDay(plan.task.start) : dayCell(plan.start)) },
    { header: text.endDate, width: 13, cell: (plan) => (plan.issue ? givenDay(plan.task.end) : dayCell(plan.end)) },
    {
      header: text.workdaysHeader, width: 10,
      cell: ({ start, end }) => (start === null || end === null ? null : { value: calendar.count(start, end), style: style.number }),
    },
    { header: text.progressField, width: 10, cell: ({ progress }) => (progress === null ? null : { value: progress / 100, style: style.percent }) },
    { header: text.statusField, width: 10, cell: (plan) => words(texts.status(plan)) },
    { header: text.assigneeField, width: 14, cell: ({ task }) => words(task.assignee) },
    {
      header: text.predecessorsHeader, width: 36,
      cell: (_, at) => words(before.get(at)?.map((link) => `${numbers[link.from]} ${plans[link.from].task.name} [${text.linkType(link.type)}]`).join("\n")),
    },
    { header: text.descriptionField, width: 30, cell: ({ task }) => words(task.description) },
  ];
  if (showBaseline && plans.some(({ baseline }) => baseline)) columns.push(
    { header: text.baselineStart, width: 13, cell: ({ baseline }) => dayCell(baseline && baseline.start) },
    { header: text.baselineEnd, width: 13, cell: ({ baseline }) => dayCell(baseline && baseline.end) },
  );
  if (critical.size) columns.push({ header: text.critical, width: 12, cell: (_, at) => words(critical.has(at) && text.critical) });
  if (problems.some(Boolean)) columns.push({ header: text.issuesHeader, width: 40, cell: (_, at) => words(problems[at]) });

  const names = columns.map((_, index) => columnName(index));
  const line = (row: number, attributes: string, cells: readonly Cell[]) =>
    `<row r="${row}"${attributes}>${cells.map((cell, index) => cellXml(`${names[index]}${row}`, cell)).join("")}</row>`;
  let deepest = 0;
  const rows = plans.map((plan, at) => {
    const depth = Math.min(plan.level - 1, maxOutline);
    deepest = Math.max(deepest, depth);
    return line(at + 2, depth ? ` outlineLevel="${depth}"` : "", columns.map(({ cell }) => cell(plan, at)));
  });
  const area = `A1:${names[names.length - 1]}${plans.length + 1}`;
  const worksheet = `${xmlDeclaration}<worksheet xmlns="${spreadsheetNamespace}">`
    // A parent stands above the rows that it folds.
    + `<sheetPr><outlinePr summaryBelow="0"/><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="${area}"/>`
    + `<sheetViews><sheetView workbookViewId="0"><pane xSplit="2" ySplit="1" topLeftCell="C2" activePane="bottomRight" state="frozen"/><selection pane="topRight" activeCell="C1" sqref="C1"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/><selection pane="bottomRight" activeCell="C2" sqref="C2"/></sheetView></sheetViews>`
    + `<sheetFormatPr defaultRowHeight="15"${deepest ? ` outlineLevelRow="${deepest}"` : ""}/>`
    + `<cols>${columns.map(({ width }, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join("")}</cols>`
    + `<sheetData>${line(1, "", columns.map(({ header }) => words(header, style.header)))}${rows.join("")}</sheetData>`
    + `<autoFilter ref="${area}"/>`
    + `<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>`
    // 1.10 is not 1.1, so the numbers of the tasks are text.
    + `<ignoredErrors><ignoredError sqref="A2:A${plans.length + 1}" numberStoredAsText="1"/></ignoredErrors></worksheet>`;
  return workbookFile({ sheetName: sheetNameOf(label, text.sheetName), styles: stylesXml(tools), worksheet });
}
