import { canStreamPng, streamPng } from "../../shared/png-file";
import type { GanttExportSource } from "./gantt-export";
import type { DayRange, TickUnit } from "./gantt-model";
import { createPainter, readTheme, type Painter, type Sheet } from "./gantt-paint";
import { createPdf } from "./gantt-pdf";

const margin = 16;
/** Narrowest time axis that still says something, and the one that a short period fills. */
const minAxis = 480, usualAxis = 960;
/** Above the first two Safari on iPhone returns an empty canvas. Many viewers refuse images beyond the others. */
const canvasPixels = 16_777_216, canvasSide = 8192, filePixels = 64_000_000, fileSide = 32_767;
/** A4 on its side in pt. One px is 0.6 pt, so the 14px of a name print as 8.4 pt. */
const pageWidth = 841.89, pageHeight = 595.28, unit = 0.6, pageDensity = 2;
/** Pages before the days get narrower, and before a file stops being useful. */
const fewPages = 120, maxPages = 500;
/** An unreachable font must not hold the file back. */
const fontWait = 5000;

const tooLarge = () => new RangeError("작업이 너무 많아 파일 하나에 담을 수 없습니다.");
const wait = () => new Promise<void>((resolve) => { setTimeout(resolve); });

/** Waits for the fonts, because a chart that draws only some rows may not have loaded all characters. */
async function prepare(source: GanttExportSource, root: HTMLElement) {
  const { ownerDocument: document } = root, theme = readTheme(root);
  const canvas = document.createElement("canvas"), context = canvas.getContext("2d");
  if (!context) throw new Error("이 브라우저에서는 이미지를 만들 수 없습니다.");
  canvas.lang = source.locale;
  const { fonts } = document;
  if (fonts?.load) {
    // Widths may change with the fonts, so the texts are laid out again below.
    const draft = createPainter(source, theme, context), text = draft.characters();
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      Promise.allSettled(draft.fonts.map((font) => fonts.load(font, text))),
      new Promise((resolve) => { timer = setTimeout(resolve, fontWait); }),
    ]);
    clearTimeout(timer);
  }
  return { document, painter: createPainter(source, theme, context) };
}

const rangeOf = (source: GanttExportSource): DayRange => {
  if (!source.range) throw new Error("표시할 기간이 없습니다.");
  return source.range;
};
/** The marks of the chart, or coarser ones where the days had to get narrower. */
const unitOf = ({ scale, tools: { dayWidths, tickUnit } }: GanttExportSource, dayWidth: number): TickUnit =>
  tickUnit(dayWidth < dayWidths[scale] ? "fit" : scale, dayWidth);

const blobOf = (canvas: HTMLCanvasElement, type: string) => new Promise<Blob>((resolve, reject) => {
  canvas.toBlob((blob) => (blob?.type === type ? resolve(blob) : reject(new Error("이미지를 만들지 못했습니다."))), type, 0.92);
});

/** The size of a PNG in px, and its pixels for each of them. */
export function pngLayout(source: GanttExportSource, painter: Pick<Painter, "tops" | "nameWidth" | "titleHeight" | "headHeight">, streamed: boolean): Sheet & { density: number } {
  const range = rangeOf(source), days = range.end - range.start + 1, { tops, nameWidth } = painter;
  const pixels = streamed ? filePixels : canvasPixels, side = streamed ? fileSide : canvasSide;
  const height = Math.ceil(tops[tops.length - 1] + painter.titleHeight + painter.headHeight + 2 * margin + 1);
  const most = Math.min(side, Math.floor(pixels / height)) - nameWidth - 2 * margin;
  if (height > side || most < minAxis) throw tooLarge();
  const dayWidth = Math.min(most, Math.max(usualAxis, days * source.tools.dayWidths[source.scale])) / days;
  const width = Math.ceil(nameWidth + days * dayWidth + 2 * margin);
  return {
    first: 0, last: source.rows.length, range, dayWidth, unit: unitOf(source, dayWidth), margin, width, height,
    density: Math.min(2, side / width, side / height, Math.sqrt(pixels / (width * height))),
  };
}

export async function ganttPng(source: GanttExportSource, root: HTMLElement): Promise<Blob> {
  const { document, painter } = await prepare(source, root);
  const { density, ...sheet } = pngLayout(source, painter, canStreamPng());
  const width = Math.max(1, Math.floor(sheet.width * density)), height = Math.max(1, Math.floor(sheet.height * density));
  const draw = (context: CanvasRenderingContext2D, left: number, top: number, _: number, rows: number) => {
    context.canvas.lang = source.locale;
    context.setTransform(density, 0, 0, density, -left, -top);
    painter.paint(context, sheet, { top: top / density, bottom: (top + rows) / density });
  };
  if (width > canvasSide || height > canvasSide || width * height > canvasPixels) return streamPng(document, width, height, draw, source.tools.crc32);
  const canvas = document.createElement("canvas"), context = canvas.getContext("2d");
  if (!context) throw new Error("이 브라우저에서는 이미지를 만들 수 없습니다.");
  canvas.width = width;
  canvas.height = height;
  draw(context, 0, 0, width, height);
  try {
    return await blobOf(canvas, "image/png");
  } finally {
    canvas.width = canvas.height = 0;
  }
}

/**
 * Splits the rows and the days of a chart over pages, from left to right and then down. Days on which none of the
 * rows has a bar or a note get no page.
 */
export function pdfLayout(source: GanttExportSource, painter: Pick<Painter, "tops" | "nameWidth" | "titleHeight" | "headHeight">): Sheet[] {
  const range = rangeOf(source), days = range.end - range.start + 1, { tops } = painter, { plans, rows } = source;
  const { dayWidths, taskBar } = source.tools;
  const width = pageWidth / unit, height = pageHeight / unit, edge = 36;
  const axis = width - 2 * edge - painter.nameWidth, body = height - 2 * edge - painter.titleHeight - painter.headHeight;
  const groups: [number, number][] = [];
  for (let first = 0; first < rows.length;) {
    let last = first + 1;
    while (last < rows.length && tops[last + 1] - tops[first] <= body) last += 1;
    groups.push([first, last]);
    first = last;
  }
  if (groups.length > maxPages) throw tooLarge();
  const pagesOf = (daysPerPage: number) => {
    const dayWidth = axis / daysPerPage, count = Math.ceil(days / daysPerPage), pages: Sheet[] = [];
    for (const [first, last] of groups) {
      const used = new Set<number>();
      const mark = (from: number, to: number) => {
        for (let at = Math.floor((from - range.start) / daysPerPage); at <= Math.floor((to - range.start) / daysPerPage); at += 1) used.add(at);
      };
      for (const at of rows.slice(first, last)) {
        const bar = taskBar(plans[at], range), old = source.showBaseline && plans[at].baseline && taskBar(plans[at].baseline, range);
        // The notes of the tasks without a bar stand on the first page, or on the last one.
        if (bar === "after") mark(range.end, range.end);
        else if (!bar || typeof bar === "string") mark(range.start, range.start);
        else mark(bar.start, bar.start + bar.days - 1);
        if (old && typeof old === "object") mark(old.start, old.start + old.days - 1);
      }
      for (let at = 0; at < count; at += 1) {
        const start = range.start + at * daysPerPage;
        if (used.has(at)) pages.push({
          first, last, range: { start, end: Math.min(range.end, start + daysPerPage - 1) },
          dayWidth, unit: unitOf(source, dayWidth), margin: edge, width, height,
        });
      }
    }
    return pages;
  };
  // Days may lose a fifth of their width, so a few of them do not get a page of their own.
  for (let slices = Math.max(1, Math.ceil((days * dayWidths[source.scale] * 0.8) / axis)); ; slices -= 1) {
    // Whole weeks, so a page starts where a week does.
    const pages = pagesOf(slices === 1 ? days : Math.ceil(days / slices / 7) * 7);
    if (slices === 1 || pages.length <= fewPages) return pages;
  }
}

export async function ganttPdf(source: GanttExportSource, root: HTMLElement): Promise<Blob> {
  const { document, painter } = await prepare(source, root);
  const sheets = pdfLayout(source, painter);
  const canvas = document.createElement("canvas"), context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("이 브라우저에서는 이미지를 만들 수 없습니다.");
  canvas.lang = source.locale;
  canvas.width = Math.round((pageWidth / unit) * pageDensity);
  canvas.height = Math.round((pageHeight / unit) * pageDensity);
  const pdf = createPdf({ title: source.label, lang: source.locale, width: pageWidth, height: pageHeight, unit });
  try {
    for (const [at, sheet] of sheets.entries()) {
      const texts: Parameters<typeof pdf.addPage>[3][number][] = [];
      context.setTransform(pageDensity, 0, 0, pageDensity, 0, 0);
      painter.paint(context, { ...sheet, page: sheets.length > 1 ? source.text.pageOf(at + 1, sheets.length) : undefined }, undefined, texts);
      pdf.addPage(await blobOf(canvas, "image/jpeg"), canvas.width, canvas.height, texts);
      // The page answers between two sheets.
      await wait();
    }
    return pdf.finish();
  } finally {
    canvas.width = canvas.height = 0;
  }
}
