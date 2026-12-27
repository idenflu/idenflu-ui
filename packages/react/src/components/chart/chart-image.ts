/** Space around the chart, and pixels of a PNG for each CSS pixel. */
const margin = 16, density = 3;
/** Above these Safari on iPhone returns an empty canvas. */
const maxPixels = 16_777_216, maxSide = 8192;
/** The parts a person works with. The center of a donut is read from the page, because an app fills it with anything. */
const controls = '.idsChart-export, .idsChart-tooltip, .idsChart-range, .idsChart-status, .idsChart-measure, .idsChart-action, .idsChart-toggle[aria-pressed="false"], .idsPieChart-center';
/** Marks of the chosen or pointed item. */
const reading = ".idsChart-band, .idsLineChart-cursor";
/** Everything else is left out, so nothing from the page can load a file or run in the image. */
const groups = ["g", "svg"], shapes = ["path", "rect", "line", "circle", "ellipse", "polyline", "polygon"];
const geometry = [
  "x", "y", "width", "height", "x1", "x2", "y1", "y2", "cx", "cy", "r", "rx", "ry", "d", "points", "transform", "viewBox",
  "patternUnits", "patternTransform",
];

type Color = readonly [hex: string, alpha: number];
interface Area { left: number; top: number; right: number; bottom: number }
interface Circle { x: number; y: number; r: number }
/** One line of text at its baseline. */
interface Line {
  text: string;
  x: number;
  y: number;
  width: number;
  anchor: "start" | "middle" | "end";
  font: { style: string; weight: string; size: number; family: string; numeric: string; spacing: number };
  color: Color;
  halo?: { color: Color; width: number };
  /** Every digit and the text between them. A canvas has no tabular numbers, so each digit gets its place. */
  pieces: { text: string; x: number; width: number; digit: boolean }[];
  clip?: Circle;
}

const escaped: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
/** XML has no place for control characters. */
const escape = (text: string) => text.replace(/[\0-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, "").replace(/[&<>"]/g, (character) => escaped[character]);
const round = (number: number) => Math.round(number * 100) / 100;

export function tag(name: string, attributes: Record<string, string | number | null | undefined>, content = "") {
  const written = Object.entries(attributes).map(([key, value]) =>
    (value === undefined || value === null || value === "" ? "" : ` ${key}="${typeof value === "number" ? round(value) : escape(value)}"`)).join("");
  return content ? `<${name}${written}>${content}</${name}>` : `<${name}${written}/>`;
}

const toHex = (parts: readonly number[]) => `#${parts.map((part) => Math.round(Math.min(255, Math.max(0, part))).toString(16).padStart(2, "0")).join("")}`;

/** A computed color as sRGB, which every program that opens an SVG can read. */
export function toColor(value: string, context: CanvasRenderingContext2D | null): Color {
  const [, space, list = ""] = /^(rgba?|color)\((?:srgb )?([-\d.e,/ ]+)\)$/.exec(value) ?? [];
  if (space) {
    const [red, green, blue, alpha = 1] = list.split(/[,/ ]+/).map(Number), size = space === "color" ? 255 : 1;
    return [toHex([red * size, green * size, blue * size]), alpha];
  }
  if (!context) return ["#000000", value === "transparent" ? 0 : 1];
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = "#000";
  context.fillStyle = value;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
  return [toHex([red, green, blue]), alpha / 255];
}

/** `top` painted over an opaque color. */
export function over([top, alpha]: Color, bottom: string) {
  const parts = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  const below = parts(bottom);
  return toHex(parts(top).map((part, index) => part * alpha + below[index] * (1 - alpha)));
}

/** Copies the chart without its controls, so none of them is created a second time. */
function copy(node: Node): Node {
  const result = node.cloneNode(false);
  for (const child of node.childNodes) {
    if (child.nodeType === 1 ? !(child as Element).matches(controls) : child.nodeType === 3) result.appendChild(copy(child));
  }
  return result;
}

/** What the chart shows, read before anything else can happen on the page. */
function readChart(root: HTMLElement) {
  const document = root.ownerDocument, view = document.defaultView;
  const plot = root.querySelector<SVGSVGElement>(".idsChart-plot > svg"), box = root.getBoundingClientRect();
  const drawn = plot?.getBoundingClientRect();
  if (!view || !plot || !drawn?.width || !box.width || !root.parentNode) throw new Error("이미지로 만들 차트가 화면에 없습니다.");
  // A dialog that opens may still be scaled. Widths are whole numbers here, so a small difference is no scale.
  const ratio = box.width / root.offsetWidth, zoom = Math.abs(ratio - 1) < 0.005 ? 1 : ratio;
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const colorOf = (value: string) => toColor(value, context);

  // The copy lies beside the chart for the same theme and app styles. It is gone before the page is painted.
  const clone = copy(root) as HTMLElement;
  for (const element of [clone, ...clone.querySelectorAll<HTMLElement | SVGElement>("*")]) {
    element.style.setProperty("animation", "none", "important");
    element.style.setProperty("transition", "none", "important");
  }
  const styles = { position: "absolute", inset: "0 auto auto 0", margin: "0", "box-sizing": "border-box", width: `${box.width / zoom}px`, "min-width": "0", "max-width": "none" };
  for (const [name, value] of Object.entries(styles)) clone.style.setProperty(name, value, "important");
  clone.setAttribute("aria-hidden", "true");
  const frame = clone.querySelector<HTMLElement>(".idsChart-plot")!;
  // The legend may be narrower now. A wider plot would enlarge its texts.
  frame.style.setProperty("width", `${drawn.width / zoom}px`, "important");
  const probe = document.createElement("span");
  probe.style.cssText = "display:none;forced-color-adjust:none";
  probe.style.backgroundColor = view.matchMedia?.("(forced-colors: active)").matches ? "Canvas" : "var(--ids-chart-surface, var(--ids-surface-raised))";
  frame.append(probe);

  const patterns = new Map<string, string>(), lines: Line[] = [];
  let area: Area = { left: 0, top: 0, right: 0, bottom: 0 };
  const include = (next: Area) => {
    area = { left: Math.min(area.left, next.left), top: Math.min(area.top, next.top), right: Math.max(area.right, next.right), bottom: Math.max(area.bottom, next.bottom) };
  };

  const paint = (name: "fill" | "stroke", style: CSSStyleDeclaration): Record<string, string | number> => {
    const value = style[name], [, id] = /^url\(["']?[^"')]*#([^"')]+)/.exec(value) ?? [];
    if (id) return patternOf(id) ? { [name]: `url(#${patternName(id)})` } : { [name]: "none" };
    if (value === "none") return { [name]: "none" };
    const [hex, alpha] = colorOf(value), opacity = alpha * parseFloat((name === "fill" ? style.fillOpacity : style.strokeOpacity) || "1");
    return { [name]: hex, ...(opacity < 1 ? { [`${name}-opacity`]: opacity } : {}) };
  };
  const patternName = (id: string) => `chart-${id.replace(/[^\w-]/g, "_")}`;
  const patternOf = (id: string) => {
    if (!patterns.has(id)) {
      const source = clone.querySelector(`pattern[id="${view.CSS.escape(id)}"]`);
      patterns.set(id, "");
      if (source) patterns.set(id, tag("pattern", { id: patternName(id), ...placeOf(source) }, [...source.children].map(draw).join("")));
    }
    return patterns.get(id);
  };
  const placeOf = (element: Element) => Object.fromEntries(geometry.map((name) => [name, element.getAttribute(name)]));
  /** A shape with its computed look. Texts come later, above every shape. */
  const draw = (element: Element): string => {
    const name = element.localName, group = groups.includes(name);
    if ((!group && !shapes.includes(name)) || element.matches(reading)) return "";
    const style = view.getComputedStyle(element);
    if (style.display === "none" || (!group && style.visibility !== "visible")) return "";
    const opacity = style.opacity === "1" ? undefined : style.opacity;
    if (group) {
      const content = [...element.children].map(draw).join("");
      return content && tag(name, { ...placeOf(element), opacity }, content);
    }
    // The radius of a bar comes from the style sheet.
    const radius = name === "rect" && style.rx?.endsWith("px") ? { rx: parseFloat(style.rx) || undefined } : {};
    const width = parseFloat(style.strokeWidth), stroked = style.stroke !== "none" && width > 0;
    return tag(name, {
      ...placeOf(element), ...radius, opacity, ...paint("fill", style),
      "fill-rule": style.fillRule === "evenodd" ? "evenodd" : undefined,
      ...(stroked && {
        ...paint("stroke", style),
        "stroke-width": width,
        "stroke-dasharray": style.strokeDasharray === "none" ? undefined : style.strokeDasharray.replace(/px/g, ""),
        "stroke-linecap": style.strokeLinecap === "butt" ? undefined : style.strokeLinecap,
        "stroke-linejoin": style.strokeLinejoin === "miter" ? undefined : style.strokeLinejoin,
      }),
    });
  };

  /** Reads the drawings and the texts of a part. `origin` is the corner of the image on the page. */
  const read = (part: HTMLElement, origin: { x: number; y: number }, clip?: Circle) => {
    const at = (rect: DOMRect): Area => ({
      left: (rect.left - origin.x) / zoom, top: (rect.top - origin.y) / zoom, right: (rect.right - origin.x) / zoom, bottom: (rect.bottom - origin.y) / zoom,
    });
    let content = "";
    const drawings = new Map<Element, { x: number; y: number; scale: number }>();
    for (const svg of part.querySelectorAll("svg")) {
      const rect = svg.getBoundingClientRect();
      if (svg.parentElement?.closest("svg") || !rect.width || view.getComputedStyle(svg).visibility !== "visible") continue;
      const place = at(rect), { width = 0, height = 0, x = 0, y = 0 } = svg.viewBox.baseVal ?? {};
      const scale = width && height ? Math.min((place.right - place.left) / width, (place.bottom - place.top) / height) : 1;
      const start = { x: place.left - x * scale, y: place.top - y * scale, scale };
      drawings.set(svg, start);
      include(place);
      const inside = [...svg.children].map(draw).join("");
      if (inside) content += tag("g", { transform: `translate(${round(start.x)} ${round(start.y)})${Math.abs(scale - 1) < 0.001 ? "" : ` scale(${scale})`}` }, inside);
    }
    const walker = document.createTreeWalker(part, 4), range = document.createRange();
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      const parent = node.parentElement!, style = view.getComputedStyle(parent);
      if (!node.data.trim() || style.visibility !== "visible") continue;
      const text = parent.closest<SVGElement>("text"), numeric = style.fontVariantNumeric;
      const drawing = text ? [...drawings].find(([svg]) => svg.contains(text))?.[1] : undefined;
      if (text && !drawing) continue;
      const size = parseFloat(style.fontSize) * (drawing?.scale ?? 1);
      const font: Line["font"] = {
        style: style.fontStyle, weight: style.fontWeight, size, family: style.fontFamily,
        numeric: numeric === "normal" ? "" : numeric, spacing: parseFloat(style.letterSpacing) || 0,
      };
      if (context) context.font = canvasFont(font);
      const { fontBoundingBoxAscent: ascent = size * 0.8, fontBoundingBoxDescent: descent = size * 0.2 } = context?.measureText("0") ?? {};
      const color = colorOf(text ? style.fill : style.color), halo = text && style.stroke !== "none" ? { color: colorOf(style.stroke), width: parseFloat(style.strokeWidth) * (drawing?.scale ?? 1) } : undefined;
      const anchor = text && (style.textAnchor === "middle" || style.textAnchor === "end") ? style.textAnchor : "start";
      const found: { top: number; line: Line }[] = [];
      const placeOfText = (from: number, to: number) => {
        range.setStart(node!, from);
        range.setEnd(node!, to);
        const rects = [...range.getClientRects()], rect = rects.find((item) => item.width > 0) ?? rects[0];
        if (!rect) return null;
        const { left, top, right, bottom } = at(rect);
        return { left, top, right, baseline: top + ((bottom - top) * ascent) / (ascent + descent) };
      };
      /** Safari gives a range in an SVG the height of the whole drawing, so the text itself is asked. */
      const placeInDrawing = (from: number, to: number) => {
        const element = parent as Element as SVGTextContentElement;
        if (to > element.getNumberOfChars()) return null;
        const start = element.getStartPositionOfChar(from), end = element.getEndPositionOfChar(from);
        const { x, y, scale } = drawing!, baseline = y + start.y * scale;
        return { left: x + Math.min(start.x, end.x) * scale, right: x + Math.max(start.x, end.x) * scale, top: baseline, baseline };
      };
      let index = 0;
      for (const character of text ? node.data.replace(/\s+/g, " ").trim() : node.data) {
        const place = (text ? placeInDrawing : placeOfText)(index, index += character.length), blank = !character.trim();
        // A space that is not shown has no width.
        if (!place || (blank && place.right <= place.left)) continue;
        const last = found[found.length - 1];
        let line = last?.line;
        if (!line || Math.abs(place.top - last.top) > size / 2) {
          if (blank) continue;
          line = { text: "", x: place.left, y: place.baseline, width: 0, anchor, font, color, halo, pieces: [], clip };
          found.push({ top: place.top, line });
        }
        const digit = /\d/.test(character), piece = line.pieces[line.pieces.length - 1], right = Math.max(place.right, line.x + line.width);
        line.x = Math.min(line.x, place.left);
        line.width = right - line.x;
        line.text += blank ? " " : character;
        if (piece && !digit && !piece.digit) {
          piece.text += blank ? " " : character;
          piece.width = Math.max(piece.x + piece.width, place.right) - Math.min(piece.x, place.left);
          piece.x = Math.min(piece.x, place.left);
        } else {
          line.pieces.push({ text: blank ? " " : character, x: place.left, width: place.right - place.left, digit });
        }
      }
      // The style sheet writes the dot between two numbers of a legend, which is no text of the page.
      const before = text ? "" : /^"(.*)"$/.exec(view.getComputedStyle(parent, "::before").content)?.[1].trim();
      if (before && found.length && parent.firstChild === node) {
        const { line } = found[0], width = context?.measureText(before).width ?? size / 2, x = at(parent.getBoundingClientRect()).left;
        found.push({ top: 0, line: { ...line, text: before, x, width, pieces: [{ text: before, x, width, digit: false }] } });
      }
      for (const { line } of found) {
        lines.push(line);
        if (!clip) include({ left: line.x, top: line.y - ascent, right: line.x + line.width, bottom: line.y + descent });
      }
    }
    return content;
  };

  root.parentNode.insertBefore(clone, root.nextSibling);
  try {
    const corner = clone.getBoundingClientRect(), now = frame.querySelector("svg")!.getBoundingClientRect();
    area = { left: 0, top: 0, right: corner.width / zoom, bottom: corner.height / zoom };
    let content = read(clone, corner);
    const center = root.querySelector<HTMLElement>(".idsPieChart-center");
    if (center) {
      // The same place in the image as over the chart on the page.
      const origin = { x: drawn.left - (now.left - corner.left), y: drawn.top - (now.top - corner.top) }, hole = center.getBoundingClientRect();
      const circle = { x: (hole.left + hole.width / 2 - origin.x) / zoom, y: (hole.top + hole.height / 2 - origin.y) / zoom, r: hole.width / 2 / zoom };
      content += read(center, origin, circle);
    }
    // Under a color that lets something through lies what is behind the chart on the page.
    const layers = [colorOf(view.getComputedStyle(probe).backgroundColor)];
    for (let element: Element | null = root; element && layers[layers.length - 1][1] < 1; element = element.parentElement) {
      layers.push(colorOf(view.getComputedStyle(element).backgroundColor));
    }
    const background = layers.reduceRight((below, layer) => over(layer, below), "#ffffff");
    const left = Math.floor(area.left - margin), top = Math.floor(area.top - margin);
    return {
      content, lines, background, left, top,
      // Browsers pick another font by language where the named one is missing.
      lang: root.closest("[lang]")?.getAttribute("lang") || undefined,
      width: Math.ceil(area.right + margin) - left,
      height: Math.ceil(area.bottom + margin) - top,
      patterns: [...patterns.values()].join(""),
    };
  } finally {
    clone.remove();
  }
}
type Chart = ReturnType<typeof readChart>;

const canvasFont = ({ style, weight, size, family }: Line["font"]) => `${style} ${weight} ${size}px ${family}`;
const clipName = ({ x, y, r }: Circle) => `chart-center-${[x, y, r].map(Math.round).join("-")}`;

function writeLine({ text, x, y, width, anchor, font, color: [fill, alpha], halo, clip }: Line) {
  const attributes = {
    x: x + (anchor === "middle" ? width / 2 : anchor === "end" ? width : 0), y, "text-anchor": anchor === "start" ? undefined : anchor,
    // Another font takes the same width where this one is missing, so nothing is cut off or covered.
    textLength: width, lengthAdjust: "spacingAndGlyphs",
    "font-family": font.family, "font-size": font.size, "font-weight": font.weight, "font-style": font.style === "normal" ? undefined : font.style,
    "font-variant": font.numeric, "letter-spacing": font.spacing || undefined, "clip-path": clip && `url(#${clipName(clip)})`,
  };
  const content = escape(text.trimEnd());
  // A text of its own, because some programs do not know paint-order and would cover the number.
  return (halo ? tag("text", { ...attributes, fill: halo.color[0], stroke: halo.color[0], "stroke-width": halo.width, "stroke-linejoin": "round", "aria-hidden": "true" }, content) : "")
    + tag("text", { ...attributes, fill, "fill-opacity": alpha < 1 ? alpha : undefined }, content);
}

function writeSvg({ content, lines, background, patterns, lang, left, top, width, height }: Chart, scale: number, label?: string) {
  const clip = lines.find((line) => line.clip)?.clip, texts = label !== undefined;
  const defs = patterns + (clip && texts ? tag("clipPath", { id: clipName(clip) }, tag("circle", { cx: clip.x, cy: clip.y, r: clip.r })) : "");
  return tag("svg", { xmlns: "http://www.w3.org/2000/svg", width: width * scale, height: height * scale, viewBox: `${left} ${top} ${width} ${height}`, role: texts ? "img" : undefined, "xml:lang": lang }, [
    texts ? tag("title", {}, escape(label)) : "",
    defs && tag("defs", {}, defs),
    tag("rect", { x: left, y: top, width, height, fill: background }),
    content,
    texts ? lines.map(writeLine).join("") : "",
  ].join(""));
}

/** The shapes come from the SVG. An image has no fonts of the page, so the canvas writes the texts itself. */
async function drawPng(chart: Chart, document: Document) {
  const { width, height, left, top, lines, lang } = chart;
  const scale = Math.min(density, Math.sqrt(maxPixels / (width * height)), maxSide / width, maxSide / height);
  const canvas = document.createElement("canvas"), context = canvas.getContext("2d");
  if (lang) canvas.lang = lang;
  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);
  if (!context) throw new Error("이 브라우저에서는 PNG 이미지를 만들 수 없습니다.");
  const image = document.createElement("img");
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("차트 이미지를 그리지 못했습니다."));
    // No file and no object URL to clean up.
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(writeSvg(chart, scale))}`;
  });
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  context.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
  for (const { pieces, y, font, color: [fill, alpha], halo, clip } of lines) {
    context.save();
    if (clip) {
      context.beginPath();
      context.arc(clip.x, clip.y, clip.r, 0, 2 * Math.PI);
      context.clip();
    }
    if (lang && "lang" in context) (context as { lang: string }).lang = lang;
    context.font = canvasFont(font);
    if (font.spacing && "letterSpacing" in context) context.letterSpacing = `${font.spacing}px`;
    // Another font than on the page is narrowed, so the texts stay apart.
    const places = pieces.map((piece) => ({ text: piece.text, room: piece.width + 1, x: piece.x + (piece.digit ? (piece.width - context.measureText(piece.text).width) / 2 : 0) }));
    if (halo) {
      context.strokeStyle = halo.color[0];
      context.lineWidth = halo.width;
      context.lineJoin = "round";
      for (const { text, x, room } of places) context.strokeText(text, x, y, room);
    }
    context.fillStyle = fill;
    context.globalAlpha = alpha;
    for (const { text, x, room } of places) context.fillText(text, x, y, room);
    context.restore();
  }
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG 이미지를 만들지 못했습니다."))), "image/png");
  });
}

/**
 * The chart as it is drawn now, in a file that needs neither the page nor its styles. `root` is read before the
 * first wait, so the chart may change right after the call. `label` names the image for screen readers.
 */
export async function chartImage(root: HTMLElement, format: "png" | "svg", label: string): Promise<Blob> {
  const chart = readChart(root);
  return format === "png" ? drawPng(chart, root.ownerDocument) : new Blob([writeSvg(chart, 1, label)], { type: "image/svg+xml" });
}
