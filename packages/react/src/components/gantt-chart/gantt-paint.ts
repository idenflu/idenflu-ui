import { linksBefore, type GanttExportSource } from "./gantt-export";
import type { LinkSpace } from "./gantt-links";
import type { AxisPart, DayRange, TaskPlan, TickUnit } from "./gantt-model";

/** Sizes in CSS px. A file has room of its own, so they do not follow the window. */
const bandHeight = 28, weekdayHeight = 40, todayHeight = 20, titleHeight = 56;
const nameLine = 20, factLine = 16, indentWidth = 14, cellPadding = 12;
/** Lines of one text. A longer one ends in an ellipsis, so every row fits a page. */
const nameLines = 6, factLines = 4, issueCount = 6;

type Context = CanvasRenderingContext2D;
interface Font { size: number; weight: string }
/** One line of text that a PDF repeats as real characters over the image. */
export interface PaintedText { text: string; x: number; y: number; width: number; size: number }

const colors = {
  canvas: "canvas", surface: "surface", text: "text", secondary: "text-secondary", muted: "text-muted", danger: "text-danger",
  inverse: "surface-inverse", onInverse: "text-on-color", border: "border", subtle: "border-subtle", strong: "border-hover",
  primary: "primary", primaryBg: "surface-selected", late: "danger", lateBg: "danger-lightest", done: "success", doneBg: "success-lightest",
  hover: "surface-hover", pressed: "surface-pressed",
};
export interface PaintTheme {
  colors: Record<keyof typeof colors, string>;
  family: string;
  title: Font;
  name: Font;
  strong: Font;
  fact: Font;
  band: Font;
}

/** Tokens at the place of the chart, so the file has its theme and the colors of the app. */
export function readTheme(root: HTMLElement): PaintTheme {
  const view = root.ownerDocument.defaultView!, probe = root.ownerDocument.createElement("span");
  probe.style.cssText = "display:none;forced-color-adjust:none";
  root.append(probe);
  const styles = view.getComputedStyle(probe);
  const read = (property: "color" | "fontSize" | "fontWeight", token: string) => {
    probe.style[property] = `var(--ids-${token})`;
    return styles[property];
  };
  const size = (token: string, normal: number) => parseFloat(read("fontSize", token)) || normal;
  const weight = (token: string, normal: string) => read("fontWeight", token) || normal;
  try {
    const body = size("font-size-body", 14), caption = size("font-size-caption", 12);
    const medium = weight("font-weight-medium", "500"), semibold = weight("font-weight-semibold", "600");
    return {
      colors: Object.fromEntries(Object.entries(colors).map(([name, token]) => [name, read("color", token)])) as PaintTheme["colors"],
      family: styles.fontFamily || "sans-serif",
      title: { size: body + 3, weight: semibold },
      name: { size: body, weight: medium },
      strong: { size: body, weight: semibold },
      fact: { size: caption, weight: "400" },
      band: { size: caption, weight: semibold },
    };
  } finally {
    probe.remove();
  }
}

/** A part of the chart on one image: some rows and some days. */
export interface Sheet {
  first: number;
  /** One more than the last row. */
  last: number;
  range: DayRange;
  dayWidth: number;
  unit: TickUnit;
  /** Space on every side. */
  margin: number;
  width: number;
  height: number;
  /** Position among the pages. */
  page?: string;
}

interface RowText { lines: { text: string; font: Font; color: string; indent: number; height: number }[]; height: number }

export type Painter = ReturnType<typeof createPainter>;

/** Measures every row and draws any part of them. `context` is only for measuring. */
export function createPainter(source: GanttExportSource, theme: PaintTheme, context: Context) {
  const { plans, rows, range: fullRange, calendar, critical, issues, texts, text, formats, compact, showBaseline } = source;
  const { axisParts, dayDate, freeParts, halfHeights, isSummary, linkShape, taskBar } = source.tools;
  const ink = theme.colors, half = halfHeights[compact ? "compact" : "default"], barHeight = half.bar * 2;
  const padding = compact ? 6 : 8;
  const ticksHeight = source.showWeekdays ? weekdayHeight : bandHeight;
  const headHeight = bandHeight + ticksHeight + todayHeight;

  let current: Context | null = null, currentFont = "";
  const setFont = (target: Context, { size, weight }: Font) => {
    const font = `${weight} ${size}px ${theme.family}`;
    if (target === current && font === currentFont) return;
    target.font = font;
    current = target;
    currentFont = font;
  };
  const measure = (value: string, font: Font) => {
    setFont(context, font);
    return context.measureText(value).width;
  };
  const shorten = (value: string, font: Font, width: number) => {
    if (measure(value, font) <= width) return value;
    const characters = [...value];
    let low = 0, high = characters.length;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (measure(`${characters.slice(0, middle).join("").trimEnd()}…`, font) <= width) low = middle;
      else high = middle - 1;
    }
    return `${characters.slice(0, low).join("").trimEnd()}…`;
  };
  /** Breaks at spaces as the page does, and inside a word only when it is wider than the column. */
  const wrap = (value: string, font: Font, width: number, most: number) => {
    const lines: string[] = [];
    let line = "", rest = "";
    const words = value.trim().split(/[ \t\r\n]+/);
    for (let at = 0; at < words.length; at += 1) {
      const joined = line ? `${line} ${words[at]}` : words[at];
      if (measure(joined, font) <= width) line = joined;
      else {
        if (line) lines.push(line);
        line = words[at];
        while (measure(line, font) > width && lines.length < most) {
          const characters = [...line];
          let count = characters.length - 1;
          // Halving first keeps a very long word cheap.
          while (count > 1 && measure(characters.slice(0, count >> 1).join(""), font) > width) count >>= 1;
          while (count > 1 && measure(characters.slice(0, count).join(""), font) > width) count -= 1;
          lines.push(characters.slice(0, Math.max(1, count)).join(""));
          line = characters.slice(Math.max(1, count)).join("");
          if (!line) break;
        }
      }
      if (lines.length >= most) {
        rest = [line, ...words.slice(at + 1)].filter(Boolean).join(" ");
        line = "";
        break;
      }
    }
    if (line) lines.push(line);
    // The last line takes a taste of what is missing, so the ellipsis says that there is more.
    if (rest) lines[most - 1] = shorten(`${lines[most - 1]} ${rest.slice(0, 200)}`, font, width);
    return lines;
  };

  /* Rows. */
  const nameWidth = Math.round(Math.min(360, Math.max(compact ? 220 : 260, source.nameWidth)));
  const numbers = source.tools.taskNumbers(plans), before = linksBefore(source.links);
  const typed = source.links.some(({ type }) => type !== "FS");
  const rowText = (at: number): RowText => {
    const plan = plans[at], { task } = plan, summary = isSummary(plan);
    const indent = Math.min(plan.level - 1, 8) * indentWidth, room = nameWidth - 2 * cellPadding - indent;
    const lines: RowText["lines"] = [];
    const add = (value: string, font: Font, color: string, height: number, most: number) => {
      for (const line of wrap(value, font, room, most)) lines.push({ text: line, font, color, indent, height });
    };
    add(task.name, summary ? theme.strong : theme.name, ink.text, nameLine, compact ? 1 : nameLines);
    const facts = [
      texts.status(plan), critical.has(at) && text.critical, texts.period(plan), plan.progress !== null && text.progress(plan.progress),
    ].filter(Boolean).join(", ");
    if (!compact && task.description) add(task.description, theme.fact, ink.secondary, factLine, factLines);
    if (facts) add(facts, theme.fact, ink.secondary, factLine, compact ? 1 : factLines);
    if (!compact) {
      const earlier = before.get(at);
      if (earlier) {
        const names = earlier.map(({ from, type }) => `${numbers[from]} ${plans[from].task.name}${typed ? ` [${text.linkType(type)}]` : ""}`);
        add(text.predecessors(names.join(", ")), theme.fact, ink.secondary, factLine, factLines);
      }
      for (const issue of (issues.get(at) ?? []).slice(0, issueCount)) add(`! ${issue}`, theme.fact, ink.danger, factLine, factLines);
    }
    return { lines, height: Math.max(barHeight + 16, lines.reduce((sum, { height }) => sum + height, 2 * padding)) };
  };
  const rowTexts = rows.map(rowText);
  const tops = [0];
  for (const { height } of rowTexts) tops.push(tops[tops.length - 1] + height);

  /** Texts of the title and the axis, for the fonts to load. */
  const characters = () => {
    const used = new Set(`${source.label}0123456789…,.~–-()!/ ${text.task}${text.today}`);
    const add = (value: string) => { for (const character of value) used.add(character); };
    for (const { lines } of rowTexts) for (const { text: line } of lines) add(line);
    for (const line of [text.unscheduled, text.invalidDate, text.reversedDates, text.beforeRange, text.afterRange, text.pageOf(1, 1)]) add(line);
    for (let month = 0; month < 12; month += 1) {
      const day = month * 31;
      for (const line of [formats.month(day), formats.monthOnly(day), formats.short(day), formats.full(day), formats.year(day), formats.weekday(day), text.quarterLabel((month % 4) + 1)]) add(line);
    }
    return [...used].join("");
  };

  /** Draws the part of a sheet between two heights. `painted` collects its texts. */
  const paint = (target: Context, sheet: Sheet, band = { top: 0, bottom: sheet.height }, painted?: PaintedText[]) => {
    const { first, last, range, dayWidth, unit, margin, width, height } = sheet;
    const left = margin + nameWidth, axisWidth = (range.end - range.start + 1) * dayWidth, right = left + axisWidth;
    const headTop = margin + titleHeight, bodyTop = headTop + headHeight, bodyHeight = tops[last] - tops[first], bodyBottom = bodyTop + bodyHeight;
    const seen = (top: number, size: number) => top < band.bottom && top + size > band.top;
    const x = (day: number) => left + (day - range.start) * dayWidth;
    const fill = (color: string, ...box: [number, number, number, number]) => {
      target.fillStyle = color;
      target.fillRect(...box);
    };
    const write = (value: string, at: number, middle: number, font: Font, color: string, align: "left" | "center" | "right" = "left") => {
      if (!value) return;
      const size = measure(value, font), start = align === "left" ? at : align === "center" ? at - size / 2 : at - size;
      const y = middle + font.size * 0.36;
      setFont(target, font);
      target.fillStyle = color;
      target.fillText(value, start, y);
      painted?.push({ text: value, x: start, y, width: size, size: font.size });
    };
    /** A label only where its part of the axis has room. */
    const label = (value: string, part: AxisPart, middle: number, font: Font, color: string, align: "left" | "center") => {
      const room = part.days * dayWidth, size = measure(value, font), space = align === "left" ? 8 : 0;
      if (size + space + 2 <= room) write(value, align === "left" ? x(part.start) + space : x(part.start) + room / 2, middle, font, color, align);
    };
    const inside = (box: [number, number, number, number], draw: () => void) => {
      target.save();
      target.beginPath();
      target.rect(...box);
      target.clip();
      draw();
      target.restore();
      // The saved font came back with the rest.
      current = null;
    };

    current = null;
    target.textBaseline = "alphabetic";
    target.textAlign = "left";
    fill(ink.canvas, 0, band.top, width, band.bottom - band.top);

    /* Title. */
    if (seen(margin, titleHeight)) {
      const period = fullRange ? text.period(formats.full(fullRange.start), formats.full(fullRange.end)) : "";
      const page = sheet.page ? measure(sheet.page, theme.fact) + 16 : 0;
      write(shorten(source.label, theme.title, width - 2 * margin - page), margin, margin + 13, theme.title, ink.text);
      if (sheet.page) write(sheet.page, width - margin, margin + 13, theme.fact, ink.secondary, "right");
      write(shorten(period, theme.fact, width - 2 * margin), margin, margin + 35, theme.fact, ink.secondary);
    }

    /* Axis. */
    if (seen(headTop, headHeight)) {
      const bandUnit = unit === "day" || unit === "week" ? "month" : "year", ticksTop = headTop + bandHeight;
      fill(ink.surface, margin, headTop, nameWidth + axisWidth, headHeight);
      write(text.task, margin + cellPadding, bodyTop - 16, theme.band, ink.text);
      for (const part of axisParts(range, bandUnit)) {
        if (part.start > range.start) fill(ink.border, x(part.start), headTop, 1, bandHeight);
        label(formats[bandUnit](part.start), part, headTop + bandHeight / 2, theme.band, ink.text, "left");
      }
      fill(ink.subtle, left, ticksTop, axisWidth, 1);
      const holidays = new Set(calendar.holidays.map(({ day }) => day));
      for (const part of axisParts(range, unit)) {
        const weekdays = source.showWeekdays && unit === "day", middle = ticksTop + ticksHeight / 2 - (weekdays ? 8 : 0);
        if (unit !== "day") {
          if (unit !== "week" || part.days > 4) {
            label(unit === "week" ? formats.short(part.start) : unit === "month" ? formats.monthOnly(part.start) : text.quarterLabel(Math.floor(dayDate(part.start).getUTCMonth() / 3) + 1),
              part, middle, theme.fact, ink.secondary, "center");
          }
          continue;
        }
        const color = holidays.has(part.start) ? ink.danger : calendar.isWorking(part.start) ? ink.secondary : ink.muted;
        label(`${dayDate(part.start).getUTCDate()}`, part, middle, theme.fact, color, "center");
        if (weekdays) label(formats.weekday(part.start), part, middle + 16, theme.fact, color, "center");
      }
      fill(ink.border, margin, bodyTop - 1, nameWidth + axisWidth, 1);
      fill(ink.border, margin, headTop, nameWidth + axisWidth, 1);
    }

    /* Behind the bars. */
    const { today } = source, now = today !== null && today >= range.start && today <= range.end ? x(today + 0.5) : null;
    if (seen(bodyTop, bodyHeight)) {
      if (unit === "day" || (source.shadeWeeks && unit === "week")) {
        target.globalAlpha = 0.04;
        for (const { start, days } of freeParts(range, calendar.isWorking)) fill(ink.text, x(start), bodyTop, days * dayWidth, bodyHeight);
        target.globalAlpha = 1;
      }
      for (const { start } of axisParts(range, unit === "day" ? "week" : unit)) {
        if (start > range.start) fill(ink.subtle, x(start), bodyTop, 1, bodyHeight);
      }
    }
    for (let row = first; row < last; row += 1) {
      const top = bodyTop + tops[row] - tops[first], size = rowTexts[row].height;
      if (row > first && seen(top, 1)) fill(ink.subtle, margin, top - 1, nameWidth + axisWidth, 1);
      if (!seen(top, size)) continue;
      let y = top + (size - rowTexts[row].lines.reduce((sum, line) => sum + line.height, 0)) / 2;
      for (const line of rowTexts[row].lines) {
        write(line.text, margin + cellPadding + line.indent, y + line.height / 2, line.font, line.color);
        y += line.height;
      }
    }
    if (now !== null && seen(bodyTop, bodyHeight)) fill(ink.inverse, now - 1, bodyTop, 2, bodyHeight);
    if (now !== null && seen(headTop, headHeight)) {
      const size = measure(text.today, theme.band) + 8, start = Math.min(Math.max(now - size / 2, left), right - size);
      fill(ink.inverse, start, bodyTop - 17, size, 17);
      write(text.today, start + size / 2, bodyTop - 8.5, theme.band, ink.onInverse, "center");
    }
    fill(ink.border, left, Math.max(headTop, band.top), 1, Math.max(0, Math.min(bodyBottom, band.bottom) - Math.max(headTop, band.top)));
    if (seen(bodyBottom, 1)) fill(ink.border, margin, bodyBottom, nameWidth + axisWidth, 1);

    /* Bars. */
    inside([left + 1, bodyTop, axisWidth - 1, bodyHeight], () => {
      for (let row = first; row < last; row += 1) {
        const top = bodyTop + tops[row] - tops[first], size = rowTexts[row].height, plan = plans[rows[row]];
        if (seen(top, size)) paintBar(plan, critical.has(rows[row]), top + size / 2);
      }
      paintLinks();
    });

    function paintBar(plan: TaskPlan, isCritical: boolean, middle: number) {
      const { task, milestone, progress } = plan, summary = isSummary(plan);
      const place = fullRange && taskBar(plan, fullRange);
      const note = plan.issue ? text[plan.issue] : place === "before" ? text.beforeRange : place === "after" ? text.afterRange : null;
      // The note stands where the reader looks for the bar: on the first page, or on the last one.
      if (note && (place === "after" ? range.end === fullRange?.end : range.start === fullRange?.start)) {
        const shown = shorten(note, theme.fact, axisWidth - 2 * cellPadding);
        write(shown, place === "after" ? right - cellPadding : left + cellPadding, middle, theme.fact, plan.issue && plan.issue !== "unscheduled" ? ink.danger : ink.secondary, place === "after" ? "right" : "left");
      }
      const old = showBaseline && plan.baseline && taskBar(plan.baseline, range);
      if (old && typeof old === "object") {
        if (milestone) fill(ink.strong, x(old.start + 0.5) - 4, middle + half.bar + 2, 8, 4);
        else fill(ink.strong, x(old.start), middle + half.bar + 2, Math.max(2, old.days * dayWidth), 4);
      }
      const bar = taskBar(plan, range);
      if (!bar || typeof bar === "string") return;
      const paused = task.status === "onHold" && !summary;
      const [main, back] = summary ? [ink.inverse, ink.pressed]
        : task.status === "delayed" ? [ink.late, ink.lateBg]
          : task.status === "done" ? [ink.done, ink.doneBg]
            : paused ? [ink.secondary, ink.hover] : [ink.primary, ink.primaryBg];
      const edge = isCritical ? ink.text : main, line = isCritical ? 2 : 1;
      const stripes = (area: () => void, from: number, to: number, top: number, bottom: number) => {
        target.save();
        area();
        target.clip();
        target.fillStyle = ink.canvas;
        target.fillRect(from, top, to - from, bottom - top);
        target.strokeStyle = back;
        target.lineWidth = 4;
        target.beginPath();
        const tall = bottom - top;
        for (let at = from - tall; at < to; at += 8 * Math.SQRT2) {
          target.moveTo(at, bottom + 2);
          target.lineTo(at + tall + 4, top - 2);
        }
        target.stroke();
        target.restore();
      };
      target.strokeStyle = edge;
      target.lineWidth = line;
      if (milestone) {
        const center = x(bar.start + 0.5), reach = half.milestone - line / 2;
        const diamond = () => {
          target.beginPath();
          target.moveTo(center, middle - reach);
          target.lineTo(center + reach, middle);
          target.lineTo(center, middle + reach);
          target.lineTo(center - reach, middle);
          target.closePath();
        };
        if (paused) stripes(diamond, center - reach, center + reach, middle - reach, middle + reach);
        diamond();
        target.fillStyle = main;
        if (!paused) target.fill();
        target.stroke();
        return;
      }
      const tall = summary ? half.summary * 2 : barHeight, start = x(bar.start), size = Math.max(2, bar.days * dayWidth), top = middle - tall / 2;
      if (paused) {
        stripes(() => {
          target.beginPath();
          target.rect(start, top, size, tall);
        }, start, start + size, top, top + tall);
      } else fill(back, start, top, size, tall);
      if (progress !== null) {
        const from = plan.start ?? plan.end!, total = (plan.end ?? plan.start!) - from + 1;
        const done = (from + (total * progress) / 100 - bar.start) * dayWidth;
        if (done > 0) fill(main, start, top, Math.min(size, done), tall);
      }
      // A missing date leaves that side dashed. A task that goes on beyond the days has no side there.
      const [l, r, t, b] = [start + line / 2, start + size - line / 2, top + line / 2, top + tall - line / 2];
      target.setLineDash(plan.start === null || plan.end === null ? [3, 2] : []);
      target.beginPath();
      target.moveTo(start, t);
      target.lineTo(start + size, t);
      target.moveTo(start, b);
      target.lineTo(start + size, b);
      if (!bar.cutStart) {
        target.moveTo(l, top);
        target.lineTo(l, top + tall);
      }
      if (!bar.cutEnd) {
        target.moveTo(r, top);
        target.lineTo(r, top + tall);
      }
      target.stroke();
      target.setLineDash([]);
    }

    function paintLinks() {
      if (!fullRange) return;
      const at = (row: number) => ({ top: bodyTop + tops[row] - tops[first], height: rowTexts[row].height });
      const space: LinkSpace = { plans, rows, range: fullRange, x, position: at, density: compact ? "compact" : "default" };
      // Those that stand out are drawn over the others.
      const order = (link: { conflict: boolean; critical: boolean }) => Number(link.conflict || link.critical);
      for (const link of [...source.shownLinks].sort((a, b) => order(a) - order(b))) {
        const upper = Math.min(link.fromRow, link.toRow), lower = Math.max(link.fromRow, link.toRow);
        if (lower < first || upper >= last) continue;
        const a = at(link.fromRow), b = at(link.toRow);
        if (!seen(Math.min(a.top, b.top), Math.max(a.top + a.height, b.top + b.height) - Math.min(a.top, b.top))) continue;
        const path = linkShape(space, link, (tail, between, tip) =>
          Math.max(tail, between, tip) >= left && Math.min(tail, between, tip) <= right
        );
        if (!path) continue;
        const color = link.conflict ? ink.danger : link.critical ? ink.text : ink.strong;
        target.strokeStyle = target.fillStyle = color;
        target.lineWidth = link.critical ? 2.5 : 1.5;
        target.setLineDash(link.conflict ? [4, 3] : []);
        target.stroke(new Path2D(path.line));
        target.fill(new Path2D(path.arrow));
      }
      target.setLineDash([]);
    }
  };

  return {
    paint, characters, nameWidth, tops, titleHeight, headHeight,
    fonts: [theme.title, theme.name, theme.strong, theme.fact, theme.band].map(({ size, weight }) => `${weight} ${size}px ${theme.family}`),
  };
}
