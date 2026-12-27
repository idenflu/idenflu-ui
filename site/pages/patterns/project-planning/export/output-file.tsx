// Files made from a drawing of our own instead of a copy of the page. Nothing from the DOM enters
// them, so a scrolled view, a dark theme or a style sheet cannot change the result.

export type OutputFont = { size: number; weight: 400 | 600; family: string };
export type OutputMark =
  | { type: "rect"; x: number; y: number; width: number; height: number; fill?: string; stroke?: string; dashed?: boolean }
  | { type: "path"; d: string; stroke?: string; fill?: string; width?: number }
  | { type: "text"; x: number; y: number; text: string; fill: string; font: OutputFont };
/** 이미지 한 장이나 인쇄 한 쪽입니다. 크기는 px이고 비율을 그대로 유지합니다. */
export type OutputPage = { width: number; height: number; background: string; marks: OutputMark[] };
export type OutputMeasure = (text: string, font: OutputFont) => number;
export type OutputCell = string | number | null | undefined;

/** iPhone의 Safari는 이보다 큰 캔버스를 빈 그림으로 만듭니다. */
const outputMaxPixels = 16_777_216, outputMaxSide = 8192;
export const outputPrintSize = { width: 1046, height: 700 };

/** 캔버스가 없는 환경에서는 한글을 글자 크기만큼, 나머지는 0.6배로 어림합니다. */
export const estimateText: OutputMeasure = (text, { size }) =>
  Array.from(text).reduce((sum, character) => sum + (character > "\u1100" ? size : size * 0.6), 0);

export function createMeasure(): OutputMeasure {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return estimateText;
  return (text, { size, weight, family }) => {
    context.font = `${weight} ${size}px ${family}`;
    return context.measureText(text).width;
  };
}

/** 단어 단위로 줄을 바꾸고, 한 줄보다 긴 단어만 글자 단위로 나눕니다. 내용을 잘라 내지 않습니다. */
export function wrapText(text: string, width: number, font: OutputFont, measure: OutputMeasure): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/)) {
    const joined = line ? `${line} ${word}` : word;
    if (measure(joined, font) <= width) { line = joined; continue; }
    if (line) lines.push(line);
    line = "";
    for (const character of Array.from(word)) {
      if (line && measure(line + character, font) > width) { lines.push(line); line = ""; }
      line += character;
    }
  }
  return line ? [...lines, line] : lines.length ? lines : [""];
}

const outputEntities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
/** 입력한 이름은 글자로만 들어갑니다. XML에 쓸 수 없는 제어 문자는 지웁니다. */
export const escapeMarkup = (text: string) => Array.from(text)
  .filter((character) => !/^[\0-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff\ud800-\udfff]$/.test(character))
  .map((character) => outputEntities[character] ?? character).join("");
const rounded = (value: number) => Math.round(value * 100) / 100;

/** 외부 글꼴, 스타일, 스크립트, 링크가 없는 SVG입니다. 글꼴이 없는 곳에서도 글자 폭을 유지합니다. */
export function svgText({ width, height, background, marks }: OutputPage, label: string, measure: OutputMeasure = estimateText): string {
  const attributes = (values: Record<string, string | number | undefined>) => Object.entries(values)
    .map(([name, value]) => (value === undefined ? "" : ` ${name}="${typeof value === "number" ? rounded(value) : escapeMarkup(value)}"`)).join("");
  const body = marks.map((mark) => {
    if (mark.type === "rect") return `<rect${attributes({ x: mark.x, y: mark.y, width: mark.width, height: mark.height, fill: mark.fill ?? "none", stroke: mark.stroke, "stroke-dasharray": mark.dashed ? "4 3" : undefined })}/>`;
    if (mark.type === "path") return `<path${attributes({ d: mark.d, fill: mark.fill ?? "none", stroke: mark.stroke, "stroke-width": mark.stroke ? mark.width ?? 1 : undefined })}/>`;
    if (!mark.text) return "";
    return `<text${attributes({
      x: mark.x, y: mark.y, fill: mark.fill, "font-family": mark.font.family, "font-size": mark.font.size, "font-weight": mark.font.weight,
      textLength: measure(mark.text, mark.font), lengthAdjust: "spacingAndGlyphs",
    })}>${escapeMarkup(mark.text)}</text>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg"${attributes({ width, height, viewBox: `0 0 ${rounded(width)} ${rounded(height)}`, role: "img", "xml:lang": "ko" })}>` +
    `<title>${escapeMarkup(label)}</title><rect width="100%" height="100%" fill="${escapeMarkup(background)}"/>${body}</svg>`;
}

/** 읽을 수 있는 해상도로 만들 수 없으면 축소하지 않고 이유를 알립니다. */
export function pngDensity({ width, height }: Pick<OutputPage, "width" | "height">): number {
  const density = Math.min(2, outputMaxSide / width, outputMaxSide / height, Math.sqrt(outputMaxPixels / (width * height)));
  if (density < 1) throw new Error("PNG로 만들기에는 너무 큽니다. 조건을 좁히거나 배율을 줄이세요. SVG나 인쇄는 그대로 사용할 수 있습니다.");
  return density;
}

export async function pngBlob(page: OutputPage): Promise<Blob> {
  const density = pngDensity(page), canvas = document.createElement("canvas"), context = canvas.getContext("2d");
  if (!context) throw new Error("이 브라우저에서는 PNG를 만들 수 없습니다. SVG나 CSV로 받으세요.");
  canvas.width = Math.floor(page.width * density);
  canvas.height = Math.floor(page.height * density);
  context.scale(density, density);
  context.fillStyle = page.background;
  context.fillRect(0, 0, page.width, page.height);
  // 그림을 이미지로 불러오지 않고 직접 그려 페이지의 글꼴을 쓰고 CSP의 img-src에도 걸리지 않습니다.
  for (const mark of page.marks) {
    if (mark.type === "text") {
      context.font = `${mark.font.weight} ${mark.font.size}px ${mark.font.family}`;
      context.fillStyle = mark.fill;
      context.fillText(mark.text, mark.x, mark.y);
      continue;
    }
    const path = mark.type === "path" ? new Path2D(mark.d) : new Path2D();
    if (mark.type === "rect") path.rect(mark.x, mark.y, mark.width, mark.height);
    context.lineWidth = mark.type === "path" ? mark.width ?? 1 : 1;
    context.setLineDash(mark.type === "rect" && mark.dashed ? [4, 3] : []);
    if (mark.fill) { context.fillStyle = mark.fill; context.fill(path); }
    if (mark.stroke) { context.strokeStyle = mark.stroke; context.stroke(path); }
  }
  return new Promise((resolve, reject) => canvas.toBlob(
    (blob) => (blob ? resolve(blob) : reject(new Error("PNG를 만들지 못했습니다. SVG나 CSV로 받으세요."))), "image/png"));
}

/** 엑셀이 한글을 읽도록 BOM을 넣습니다. 수식으로 실행될 수 있는 글자 앞에는 작은따옴표를 붙입니다. */
export function csvText(rows: readonly (readonly OutputCell[])[]): string {
  const cell = (value: OutputCell) => {
    let text = value === null || value === undefined ? "" : String(value);
    if (typeof value === "string" && /^[\s\u0000-\u0020]*[=+\-@\uff1d\uff0b\uff0d\uff20]|^[\t\r\n]/.test(text)) text = `'${text}`;
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return `\ufeff${rows.map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
}

/** 운영체제가 허용하지 않는 글자를 지웁니다. */
export const fileName = (name: string, extension: string) =>
  `${name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 80) || "export"}.${extension}`;

export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob), anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.hidden = true;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  // 브라우저가 파일을 읽은 뒤에 주소를 비웁니다.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** 인쇄 문서에서도 앱의 글꼴을 쓰도록 @font-face 규칙을 절대 주소로 옮깁니다. */
function fontRules(): string {
  const rules: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      for (const rule of Array.from(sheet.cssRules)) {
        if (!(rule instanceof CSSFontFaceRule)) continue;
        rules.push(rule.cssText.replace(/url\(["']?([^"')]+)["']?\)/g, (_, url: string) => `url("${new URL(url, sheet.href ?? document.baseURI).href}")`));
      }
    } catch { /* 다른 출처의 스타일시트는 읽을 수 없습니다. 이때는 기기의 글꼴로 인쇄합니다. */ }
  }
  return rules.join("\n").replace(/<\//g, "<\\/");
}

/** 화면을 바꾸지 않고 숨긴 문서에서 인쇄합니다. 팝업을 열지 않아 차단되지 않습니다. */
export async function printPages(pages: readonly OutputPage[], title: string, measure: OutputMeasure): Promise<void> {
  document.querySelectorAll("iframe[data-print-output]").forEach((frame) => frame.remove());
  const frame = document.createElement("iframe");
  frame.dataset.printOutput = "";
  frame.title = `${title} 인쇄`;
  frame.tabIndex = -1;
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;inset:auto auto 0 0;width:1px;height:1px;border:0;opacity:0;pointer-events:none";
  frame.srcdoc = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${escapeMarkup(title)}</title><style>${fontRules()}
@page{size:A4 landscape;margin:10mm}html,body{margin:0;background:#fff}svg{display:block;width:100%;height:auto;break-inside:avoid}svg+svg{break-before:page}
</style></head><body>${pages.map((page, index) => svgText(page, `${title} ${index + 1}/${pages.length}`, measure)).join("")}</body></html>`;
  await new Promise<void>((resolve, reject) => {
    frame.onload = () => resolve();
    frame.onerror = () => reject(new Error("인쇄할 문서를 만들지 못했습니다."));
    document.body.append(frame);
  });
  const view = frame.contentWindow;
  if (!view || typeof view.print !== "function") {
    frame.remove();
    throw new Error("이 브라우저에서는 인쇄 창을 열 수 없습니다. SVG나 PNG로 받아 인쇄하세요.");
  }
  await Promise.race([view.document.fonts?.ready, new Promise((resolve) => setTimeout(resolve, 2000))]);
  view.addEventListener("afterprint", () => setTimeout(() => frame.remove()), { once: true });
  view.focus();
  view.print();
}
