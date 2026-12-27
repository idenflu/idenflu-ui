// Draws the same data that GanttChart, KanbanBoard and a table receive. The three functions return
// pages: one page for an image, or as many as the paper needs when a page height is given.
import type { GanttChartScale, GanttChartTask, KanbanBoardAssignee, KanbanBoardCard, KanbanBoardColumn } from "@idenflu/idf-ui-react";
import { wrapText, type OutputFont, type OutputMark, type OutputMeasure, type OutputPage } from "./output-file";

export type OutputColors = Record<"canvas" | "surface" | "text" | "secondary" | "border" | "strong" | "primary" | "selected" | "success" | "successSoft" | "danger" | "dangerSoft", string>;
export type OutputTheme = { family: string; colors: OutputColors; measure: OutputMeasure };
export type OutputHeading = { title: string; notes: readonly string[] };
export type OutputOptions = OutputTheme & {
  heading: OutputHeading;
  /** 인쇄할 한 쪽의 크기입니다. 생략하면 내용에 맞는 이미지 한 장을 만듭니다. */
  paper?: { width: number; height: number };
};

/** 화면이 다크 테마여도 흰 종이에 맞는 라이트 색과 앱의 브랜드 색을 씁니다. */
export function readOutputColors(): OutputColors {
  const probe = document.createElement("span"), context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  probe.dataset.theme = "light";
  probe.hidden = true;
  document.body.append(probe);
  const read = (token: string, fallback: string) => {
    probe.style.color = "";
    probe.style.color = `var(${token}, ${fallback})`;
    if (!context) return fallback;
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = fallback;
    context.fillStyle = getComputedStyle(probe).color;
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = Array.from(context.getImageData(0, 0, 1, 1).data);
    return alpha < 255 ? fallback : `#${[red, green, blue].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
  };
  const colors = {
    canvas: "#ffffff", surface: read("--ids-surface", "#f7f7f8"), text: read("--ids-text", "#1c1c1c"),
    secondary: read("--ids-text-secondary", "#5c5c5c"), border: read("--ids-border", "#dedede"), strong: read("--ids-border-hover", "#8f8f8f"),
    primary: read("--ids-primary", "#2f6fb5"), selected: read("--ids-surface-selected", "#e4eefa"),
    success: read("--ids-success", "#1f7a4d"), successSoft: read("--ids-success-lightest", "#e6f4ec"),
    danger: read("--ids-danger", "#c2322d"), dangerSoft: read("--ids-danger-lightest", "#fdeceb"),
  };
  probe.remove();
  return colors;
}

const outputPadding = 24, outputLine = 18;

/** 제목과 조건을 그리고 내용이 시작할 위치를 돌려줍니다. */
function drawHeading(marks: OutputMark[], width: number, { heading, family, colors, measure }: OutputOptions, page: number) {
  const title: OutputFont = { size: 18, weight: 600, family }, note: OutputFont = { size: 12, weight: 400, family };
  let y = outputPadding;
  for (const text of wrapText(page ? `${heading.title} (${page + 1}쪽)` : heading.title, width, title, measure)) {
    marks.push({ type: "text", x: outputPadding, y: y + 18, text, fill: colors.text, font: title });
    y += 26;
  }
  for (const text of heading.notes.flatMap((item) => wrapText(item, width, note, measure))) {
    marks.push({ type: "text", x: outputPadding, y: y + 12, text, fill: colors.secondary, font: note });
    y += outputLine;
  }
  return y + 12;
}

/** 높이가 정해진 묶음을 쪽마다 나눕니다. 한 묶음이 한 쪽보다 크면 그 쪽만 길어지고 비율을 줄여 인쇄합니다. */
function splitPages<T>(items: readonly T[], height: (item: T) => number, room: number): T[][] {
  const pages: T[][] = [[]];
  let used = 0;
  for (const item of items) {
    const size = height(item);
    if (pages[pages.length - 1].length && used + size > room) { pages.push([]); used = 0; }
    pages[pages.length - 1].push(item);
    used += size;
  }
  return pages;
}

const outputDayMs = 86_400_000;
const outputDay = (value: string | null | undefined) => {
  const time = value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(`${value}T00:00:00Z`) : NaN;
  return Number.isNaN(time) ? null : time / outputDayMs;
};
const outputDate = (day: number) => new Date(day * outputDayMs);
const outputDayWidths: Record<Exclude<GanttChartScale, "fit">, number> = { day: 26, week: 9, month: 4, quarter: 1.8 };

const outputStatuses = { normal: "정상", delayed: "지연", done: "완료", onHold: "보류" };

export type GanttOutput = { tasks: readonly GanttChartTask[]; scale: GanttChartScale; today?: string | null };

/** 화면에 보이던 구간이 아니라 전달한 작업의 전체 기간을 그립니다. 인쇄할 때는 종이 너비에 맞춥니다. */
export function ganttPages({ tasks, scale, today }: GanttOutput, options: OutputOptions): OutputPage[] {
  const { family, colors, measure, paper } = options;
  const nameWidth = 260, title: OutputFont = { size: 13, weight: 600, family }, small: OutputFont = { size: 11, weight: 400, family };
  const names = new Map(tasks.map(({ id, name }) => [id, name]));
  const days = tasks.map(({ start, end, milestone }) => {
    const at = milestone ? outputDay(end) ?? outputDay(start) : null;
    if (at !== null) return { from: at, to: at };
    const from = outputDay(start) ?? outputDay(end), to = outputDay(end) ?? outputDay(start);
    return from === null || to === null || to < from ? null : { from, to };
  });
  const known = days.flatMap((item) => (item ? [item.from, item.to] : []));
  const weekday = (day: number) => (day + 3) % 7;
  let first = known.length ? known.reduce((a, b) => Math.min(a, b)) : outputDay(today) ?? 0, last = known.length ? known.reduce((a, b) => Math.max(a, b)) : first + 13;
  first -= weekday(first);
  last = Math.max(last, first + 13);
  last += 6 - weekday(last);
  const count = last - first + 1, fitted = paper ? paper.width - outputPadding * 2 - nameWidth : Math.max(560, Math.min(1000, count * 26));
  const unit = paper || scale === "fit" ? fitted / count : outputDayWidths[scale], axis = Math.max(unit * count, paper ? 0 : 320), step = axis / count;
  const width = nameWidth + axis + outputPadding * 2, left = outputPadding + nameWidth;

  const rows = tasks.map((task, index) => {
    const before = (task.dependsOn ?? []).flatMap((id) => names.get(id) ?? []).join(", ");
    const period = !days[index] ? "일정 미정" : task.milestone ? `${task.end ?? task.start} 마일스톤` : [task.start ?? "미정", task.end ?? "미정"].join(" ~ ");
    const lines = [
      ...wrapText(task.name, nameWidth - 20, title, measure).map((text) => ({ text, font: title })),
      ...[[task.assignee, task.description, task.status && outputStatuses[task.status]].filter(Boolean).join(" · "), [period, typeof task.progress === "number" ? `${task.progress}%` : ""].filter(Boolean).join(" · "), before && `선행: ${before}`]
        .flatMap((text) => (text ? wrapText(text, nameWidth - 20, small, measure) : [])).map((text) => ({ text, font: small })),
    ];
    return { task, index, lines, height: Math.max(40, lines.length * outputLine + 14) };
  });
  // 라벨이 겹치지 않는 가장 촘촘한 눈금을 고릅니다.
  const ticks = step >= 20 ? "day" : step * 7 >= 40 ? "week" : step * 30 >= 26 ? "month" : "quarter";
  const opens = (day: number) => ticks === "day" || (ticks === "week" ? weekday(day) === 0
    : outputDate(day).getUTCDate() === 1 && (ticks === "month" || outputDate(day).getUTCMonth() % 3 === 0));
  const tickText = (day: number) => {
    const date = outputDate(day), month = date.getUTCMonth() + 1;
    return ticks === "day" ? String(date.getUTCDate()) : ticks === "week" ? `${month}/${date.getUTCDate()}` : ticks === "month" ? `${month}월` : `${Math.ceil(month / 3)}분기`;
  };
  const headHeight = 48, probe: OutputMark[] = [];
  const room = paper ? paper.height - outputPadding - headHeight - drawHeading(probe, width - outputPadding * 2, options, 1) : Infinity;

  return splitPages(rows, (row) => row.height, room).map((shown, page) => {
    const marks: OutputMark[] = [], top = drawHeading(marks, width - outputPadding * 2, options, page), bodyTop = top + headHeight;
    const text = (value: string, x: number, y: number, font: OutputFont, fill = colors.text) => marks.push({ type: "text", x, y, text: value, font, fill });
    const bottom = bodyTop + shown.reduce((sum, row) => sum + row.height, 0);
    marks.push({ type: "rect", x: outputPadding, y: top, width: nameWidth + axis, height: headHeight, fill: colors.surface });
    text("작업", outputPadding + 10, top + 30, title);
    const upper = ticks === "day" || ticks === "week" ? "month" : "year";
    let labelEnd = 0;
    for (let day = first; day <= last; day += 1) {
      const date = outputDate(day), x = left + (day - first) * step;
      if (day === first || (date.getUTCDate() === 1 && (upper === "month" || date.getUTCMonth() === 0))) {
        const label = upper === "month" ? `${date.getUTCFullYear()}년 ${date.getUTCMonth() + 1}월` : `${date.getUTCFullYear()}년`;
        const next = upper === "month" ? Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) : Date.UTC(date.getUTCFullYear() + 1, 0, 1);
        if (day !== first) marks.push({ type: "path", d: `M${x} ${top}V${bottom}`, stroke: colors.border });
        if ((Math.min(next / outputDayMs, last + 1) - day) * step > measure(label, title) + 12) text(label, x + 6, top + 19, title);
      }
      if (day !== first && !opens(day)) continue;
      if (opens(day)) marks.push({ type: "path", d: `M${x} ${top + 26}V${ticks === "day" && weekday(day) ? top + headHeight : bottom}`, stroke: colors.border });
      const label = tickText(day);
      if ((day === first && !opens(day)) || x < labelEnd || x + measure(label, small) + 4 > left + axis) continue;
      text(label, x + 4, top + 41, small, colors.secondary);
      labelEnd = x + measure(label, small) + 6;
    }
    const bars = new Map<string, { start: number; end: number; y: number }>();
    let y = bodyTop;
    for (const { task, index, lines, height } of shown) {
      marks.push({ type: "path", d: `M${outputPadding} ${y}H${width - outputPadding}`, stroke: colors.border });
      lines.forEach((line, at) => text(line.text, outputPadding + 10, y + 20 + at * outputLine, line.font, line.font === title ? colors.text : colors.secondary));
      const range = days[index];
      if (range) {
        const x = left + (range.from - first) * step, length = (range.to - range.from + 1) * step, open = !task.start || !task.end, barY = y + height / 2 - 9;
        const [strong, soft] = task.status === "delayed" ? [colors.danger, colors.dangerSoft] : task.status === "done" ? [colors.success, colors.successSoft] : [colors.primary, colors.selected];
        const progress = Math.min(100, Math.max(0, task.progress ?? 0)), middle = x + length / 2;
        if (task.milestone) marks.push({ type: "path", d: `M${middle} ${barY}L${middle + 9} ${barY + 9}L${middle} ${barY + 18}L${middle - 9} ${barY + 9}Z`, fill: strong });
        else {
          marks.push({ type: "rect", x, y: barY, width: length, height: 18, fill: soft, stroke: strong, dashed: open });
          if (progress) marks.push({ type: "rect", x, y: barY, width: (length * progress) / 100, height: 18, fill: strong });
        }
        bars.set(task.id, task.milestone ? { start: middle - 9, end: middle + 9, y: y + height / 2 } : { start: x, end: x + length, y: y + height / 2 });
      } else text("일정 미정", left + 10, y + height / 2 + 4, small, colors.secondary);
      y += height;
    }
    for (const { task } of shown) for (const id of new Set(task.dependsOn ?? [])) {
      const from = bars.get(id), to = bars.get(task.id);
      if (!from || !to || id === task.id) continue;
      const down = to.y > from.y, x = Math.max(from.end + 6, to.start + 6);
      const line = to.start >= from.end - 1 ? `M${from.end} ${from.y}H${x}V${to.y + (down ? -13 : 13)}`
        : `M${from.end} ${from.y}H${from.end + 6}V${to.y + (down ? -20 : 20)}H${to.start + 6}V${to.y + (down ? -13 : 13)}`;
      const tip = to.start >= from.end - 1 ? x : to.start + 6, at = to.y + (down ? -9 : 9);
      marks.push({ type: "path", d: line, stroke: colors.strong }, { type: "path", d: `M${tip - 4} ${at + (down ? -5 : 5)}H${tip + 4}L${tip} ${at}Z`, fill: colors.strong });
    }
    const mark = outputDay(today);
    if (mark !== null && mark >= first && mark <= last) {
      const x = left + (mark + 0.5 - first) * step;
      marks.push({ type: "path", d: `M${x} ${bodyTop}V${bottom}`, stroke: colors.text, width: 1.5 });
      text("오늘", Math.min(x - measure("오늘", small) / 2, left + axis - measure("오늘", small)), bottom + 15, small);
    }
    marks.push({ type: "rect", x: outputPadding, y: top, width: nameWidth + axis, height: bottom - top, stroke: colors.border },
      { type: "path", d: `M${left} ${top}V${bottom}M${outputPadding} ${bodyTop}H${width - outputPadding}`, stroke: colors.border });
    return { width, height: paper ? Math.max(paper.height, bottom + outputPadding) : bottom + outputPadding, background: colors.canvas, marks };
  });
}

export type BoardOutput<Card extends KanbanBoardCard = KanbanBoardCard> = {
  columns: readonly KanbanBoardColumn[]; cards: readonly Card[]; assignees?: readonly KanbanBoardAssignee[];
  /** renderCard에 그린 내용을 글로 적습니다. 이미지에는 React 요소를 넣을 수 없습니다. */
  describe?: (card: Card) => readonly string[];
};

/** 접은 열도 모든 카드를 그립니다. 인쇄할 때 열이 길면 같은 열 제목으로 다음 쪽에 이어집니다. */
export function boardPages<Card extends KanbanBoardCard>({ columns, cards, assignees, describe }: BoardOutput<Card>, options: OutputOptions): OutputPage[] {
  const { family, colors, measure, paper } = options, gap = 12;
  const title: OutputFont = { size: 13, weight: 600, family }, small: OutputFont = { size: 11, weight: 400, family };
  const inner = paper ? paper.width - outputPadding * 2 : 0;
  // 좁은 열에 글자를 밀어 넣지 않고 다음 쪽으로 넘깁니다.
  const perPage = paper ? Math.max(1, Math.floor((inner + gap) / (190 + gap))) : Math.max(1, columns.length);
  const people = new Map(assignees?.map(({ id, name }) => [id, name]));
  const byColumn = new Map<string, Card[]>();
  for (const card of cards) {
    const own = byColumn.get(card.columnId);
    if (own) own.push(card); else byColumn.set(card.columnId, [card]);
  }
  const groups = Array.from({ length: Math.max(1, Math.ceil(columns.length / perPage)) }, (_, index) => columns.slice(index * perPage, (index + 1) * perPage));
  const pages: OutputPage[] = [];
  for (const group of groups) {
    const columnWidth = paper ? (inner - gap * (group.length - 1)) / Math.max(1, group.length) : 250;
    const width = outputPadding * 2 + Math.max(320, group.length * (columnWidth + gap) - gap), textWidth = columnWidth - 36;
    const drawn = group.map((column) => (byColumn.get(column.id) ?? []).map((card) => {
      const person = card.assigneeId ? people.get(card.assigneeId) ?? card.assigneeId : assignees ? "담당자 없음" : "";
      const lines = [
        ...wrapText(card.title, textWidth, title, measure).map((text) => ({ text, font: title })),
        ...[...(describe?.(card) ?? []), person].flatMap((text) => (text ? wrapText(text, textWidth, small, measure) : [])).map((text) => ({ text, font: small })),
      ];
      return { lines, height: lines.length * outputLine + 18 };
    }));
    const headHeight = 38, room = paper ? paper.height - outputPadding - headHeight - 8 - drawHeading([], width - outputPadding * 2, options, 1) : Infinity;
    const split = drawn.map((items) => splitPages(items, (item) => item.height + 8, room));
    for (let part = 0; part < Math.max(1, ...split.map((items) => items.length)); part += 1) {
      const marks: OutputMark[] = [], top = drawHeading(marks, width - outputPadding * 2, options, pages.length);
      const heights = split.map((items) => (items[part] ?? []).reduce((sum, item) => sum + item.height + 8, 0));
      const bottom = top + headHeight + Math.max(48, ...heights) + 4;
      group.forEach((column, index) => {
        const x = outputPadding + index * (columnWidth + gap), own = drawn[index].length;
        marks.push({ type: "rect", x, y: top, width: columnWidth, height: bottom - top, fill: colors.surface, stroke: colors.border });
        const count = column.limit === undefined ? `${own}장` : `${own} / ${column.limit}장`, countWidth = measure(count, small);
        const [name, ...more] = wrapText(column.title, textWidth - countWidth, title, measure);
        marks.push({ type: "text", x: x + 10, y: top + 24, text: `${name}${more.length ? "…" : ""}`, font: title, fill: colors.text },
          { type: "text", x: x + columnWidth - 10 - countWidth, y: top + 24, text: count, font: small, fill: colors.secondary });
        let y = top + headHeight;
        if (!own) marks.push({ type: "text", x: x + 10, y: y + 20, text: "카드가 없습니다.", font: small, fill: colors.secondary });
        for (const { lines, height } of split[index][part] ?? []) {
          marks.push({ type: "rect", x: x + 8, y, width: columnWidth - 16, height, fill: colors.canvas, stroke: colors.border });
          lines.forEach((line, at) => marks.push({ type: "text", x: x + 18, y: y + 21 + at * outputLine, text: line.text, font: line.font, fill: line.font === title ? colors.text : colors.secondary }));
          y += height + 8;
        }
      });
      pages.push({ width, height: paper ? Math.max(paper.height, bottom + outputPadding) : bottom + outputPadding, background: colors.canvas, marks });
    }
  }
  return pages;
}

export type TableOutput = { columns: readonly { label: string; width: number }[]; rows: readonly (readonly string[])[] };

/** 목록 보기를 표로 그립니다. 긴 내용은 줄을 바꿉니다. */
export function tablePages({ columns, rows }: TableOutput, options: OutputOptions): OutputPage[] {
  const { family, colors, measure, paper } = options, head: OutputFont = { size: 12, weight: 600, family }, cell: OutputFont = { size: 12, weight: 400, family };
  const total = columns.reduce((sum, { width }) => sum + width, 0), ratio = paper ? (paper.width - outputPadding * 2) / total : 1;
  const widths = columns.map(({ width }) => width * ratio), inner = total * ratio, width = inner + outputPadding * 2, headHeight = 34;
  const drawn = rows.map((row) => {
    const cells = columns.map((_, index) => wrapText(row[index] ?? "", widths[index] - 16, cell, measure));
    return { cells, height: Math.max(...cells.map((lines) => lines.length)) * outputLine + 14 };
  });
  const room = paper ? paper.height - outputPadding - headHeight - drawHeading([], inner, options, 1) : Infinity;
  return splitPages(drawn, (row) => row.height, room).map((shown, page) => {
    const marks: OutputMark[] = [], top = drawHeading(marks, inner, options, page);
    const line = (cells: string[][], y: number, font: OutputFont) => cells.forEach((lines, index) => {
      const x = outputPadding + widths.slice(0, index).reduce((sum, value) => sum + value, 0) + 8;
      lines.forEach((text, at) => marks.push({ type: "text", x, y: y + 21 + at * outputLine, text, font, fill: colors.text }));
    });
    marks.push({ type: "rect", x: outputPadding, y: top, width: inner, height: headHeight, fill: colors.surface });
    line(columns.map(({ label }) => [label]), top, head);
    let y = top + headHeight;
    for (const { cells, height } of shown) {
      marks.push({ type: "path", d: `M${outputPadding} ${y}H${outputPadding + inner}`, stroke: colors.border });
      line(cells, y, cell);
      y += height;
    }
    marks.push({ type: "rect", x: outputPadding, y: top, width: inner, height: y - top, stroke: colors.border });
    return { width, height: paper ? Math.max(paper.height, y + outputPadding) : y + outputPadding, background: colors.canvas, marks };
  });
}
