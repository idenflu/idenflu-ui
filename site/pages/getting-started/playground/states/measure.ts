import {
  composite,
  contrastRatio,
  evaluateContrast,
  parseColor,
  shadowColor,
  type ContrastCheck,
  type ContrastResult,
  type Rgba,
} from "../../../foundations/states/contrast";
import { paintedBackground } from "../../../foundations/states/painted";

type Pair = Pick<ContrastCheck, "role" | "foregroundName" | "backgroundName" | "foreground" | "background" | "exempt"> & {
  /** The criterion the pair is judged by, in words. */
  basis: string;
};

const disabledReason = "비활성 컨트롤은 WCAG 1.4.3의 대비 기준에서 제외됩니다.";
const isPainted = (color: Rgba | null) => !color || color[3] > 0;

/** Opacity and images change what is seen without changing a color, so such a pair is not judged. */
function isReadable(element: Element, end: Element) {
  let opaque = false;
  for (let node: Element | null = element; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (Number(style.opacity) < 1 || (!opaque && style.backgroundImage !== "none")) return false;
    opaque ||= (parseColor(style.backgroundColor)?.[3] ?? 0) >= 1;
    if (node === end) break;
  }
  return true;
}

/** Text only assistive technology reads, and the label a loading button hides behind its spinner. */
function isShown(element: Element, sample: Element) {
  for (let node: Element | null = element; node && node !== sample; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.display === "none" || style.visibility !== "visible" || style.opacity === "0") return false;
    if (node instanceof HTMLElement && node.offsetWidth <= 1 && node.offsetHeight <= 1) return false;
  }
  return true;
}

const shorten = (text: string) => (text.length > 16 ? `${text.slice(0, 15)}…` : text);

/** 24px, or 18.66px in bold: large text in WCAG 1.4.3, which needs 3:1 like a boundary. */
function textCriterion(style: CSSStyleDeclaration): Pick<Pair, "role" | "basis"> {
  const size = parseFloat(style.fontSize);
  return size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700)
    ? { role: "boundary", basis: "큰 글자 · WCAG 1.4.3" }
    : { role: "text", basis: "일반 글자 · WCAG 1.4.3" };
}

/** Text of a disabled control, also one beside it in the same box, such as the – between two dates. */
function isDisabled(element: Element, sample: Element) {
  if (element.closest(':disabled, [aria-disabled="true"]') || element.closest("label")?.querySelector(":disabled")) return true;
  for (let node: Element | null = element; node && node !== sample; node = node.parentElement) {
    if (!isPainted(parseColor(getComputedStyle(node).backgroundColor))) continue;
    const fields = [...node.querySelectorAll("input:not([type=checkbox], [type=radio]), textarea, select")];
    return fields.length > 0 && fields.every((field) => field.matches(":disabled"));
  }
  return false;
}

/** A chart paints bars and slices beside its text instead of behind it in the tree, so text over one is not judged. */
function isOverShape(text: SVGElement) {
  const box = text.getBoundingClientRect();
  return [...(text.ownerSVGElement?.querySelectorAll("rect, path, circle, ellipse, polygon") ?? [])].some((shape) => {
    const { fill, fillOpacity } = getComputedStyle(shape), other = shape.getBoundingClientRect();
    return fill !== "none" && isPainted(parseColor(fill)) && fillOpacity !== "0" && !shape.closest("defs, clipPath, mask")
      && other.left < box.right && other.right > box.left && other.top < box.bottom && other.bottom > box.top;
  });
}

/** Every visible text of a sample against the background painted behind it, once per color pair. */
function textPairs(sample: HTMLElement): Pair[] {
  const pairs = new Map<string, Pair>();
  const add = (element: Element, text: string) => {
    if (!text.trim() || !isShown(element, sample)) return;
    const style = getComputedStyle(element);
    const drawn = element instanceof SVGElement;
    const readable = isReadable(element, document.documentElement) && !(drawn && isOverShape(element));
    const background = readable ? paintedBackground(element) : null;
    const pair: Pair = {
      ...textCriterion(style),
      foregroundName: `‘${shorten(text.trim())}’ 글자`,
      backgroundName: "배경",
      foreground: parseColor(drawn ? style.fill : style.color),
      background,
      exempt: isDisabled(element, sample) ? disabledReason : undefined,
    };
    const key = [pair.role, pair.foreground, pair.background, pair.exempt].join("|");
    if (!pairs.has(key)) pairs.set(key, pair);
  };
  const walker = document.createTreeWalker(sample, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) if (node.parentElement) add(node.parentElement, node.nodeValue ?? "");
  for (const field of sample.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea"))
    if (!/^(checkbox|radio|range|hidden|file|color)$/.test(field.type)) add(field, field.value);
  return [...pairs.values()];
}

/** The lowest of an edge against the colors on its two sides, which is what decides if it is seen. */
function edgePair(name: string, edge: Rgba, inside: Rgba | null, outside: Rgba | null): Pair {
  const sides = [{ background: inside, backgroundName: "안쪽 배경" }, { background: outside, backgroundName: "바깥 배경" }];
  const pair = { role: "boundary" as const, basis: "상태를 알리는 경계 · WCAG 1.4.11", foregroundName: name, foreground: edge };
  if (sides.some(({ background }) => !background)) return { ...pair, background: null, backgroundName: "배경" };
  const ratio = (background: Rgba) => contrastRatio(composite([edge, background]) ?? edge, background);
  return { ...pair, ...sides.reduce((low, side) => (ratio(side.background!) < ratio(low.background!) ? side : low)) };
}

/** The second shadow of a ring, such as the canvas line that parts it from a fill of the same color. */
const separator = (shadow: string) => shadowColor(shadow.replace(/^.*?\)[^,]*(?:,\s*|$)/, ""));

/** The focus ring, drawn as an outline or a shadow. rest is the same sample without focus. */
function focusPairs(sample: HTMLElement, rest: HTMLElement): Pair[] {
  const before = [...rest.querySelectorAll("*")];
  return [...sample.querySelectorAll("*")].flatMap((element, index): Pair[] => {
    if (!before[index]) return [];
    const style = getComputedStyle(element), old = getComputedStyle(before[index]);
    const outside = paintedBackground(element.parentElement), own = paintedBackground(element);
    const outline = parseColor(style.outlineColor);
    if (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0 && outline && isPainted(outline)
      && (old.outlineStyle === "none" || old.outlineColor !== style.outlineColor)) {
      return [edgePair("포커스 표시", outline, parseFloat(style.outlineOffset) < 0 ? own : outside, outside)];
    }
    const ring = shadowColor(style.boxShadow);
    if (!ring || !isPainted(ring) || style.boxShadow === old.boxShadow) return [];
    return [edgePair("포커스 표시", ring, separator(style.boxShadow) ?? own, outside)];
  });
}

const fieldSelector = 'input, textarea, [role="combobox"]';

/** The border an error gives a field. The message adds elements, so fields are paired by their order. */
function errorPairs(sample: HTMLElement, rest: HTMLElement): Pair[] {
  const before = rest.querySelectorAll(fieldSelector), seen = new Set<Element>();
  return [...sample.querySelectorAll(fieldSelector)].flatMap((field, index): Pair[] => {
    for (let node: Element | null = field, old: Element | null = before[index] ?? null; node && old && node !== sample; node = node.parentElement, old = old.parentElement) {
      const style = getComputedStyle(node), edge = parseColor(style.borderTopColor);
      if (style.borderTopColor === getComputedStyle(old).borderTopColor || !edge || !isPainted(edge)) continue;
      if (style.borderTopStyle === "none" || parseFloat(style.borderTopWidth) === 0) continue;
      if (seen.has(node)) return [];
      seen.add(node);
      return [edgePair("오류 테두리", edge, paintedBackground(node), paintedBackground(node.parentElement))];
    }
    return [];
  });
}

const painted = ([r, g, b, a]: Rgba): Rgba => [Math.round(r), Math.round(g), Math.round(b), a];

/**
 * The lower of the computed ratio and the ratio of the 8-bit colors on the screen, as in the theme
 * editor. Rounding can take a pair from 4.508 to 4.494, and such a pair must not count as passing.
 */
function judge(check: ContrastCheck, options: { forcedColors: boolean }): ContrastResult {
  const computed = evaluateContrast(check, options);
  const over = check.foreground && check.background && composite([check.foreground, check.background]);
  if (computed.ratio === null || !over || !check.background) return computed;
  const rounded = evaluateContrast({ ...check, foreground: painted(over), background: painted(check.background) }, options);
  return rounded.ratio !== null && rounded.ratio < computed.ratio ? rounded : computed;
}

export type SampleContrast = ContrastResult & Pick<Pair, "basis">;

/** Contrast of what the sample shows: its text, and the edge that tells the state. */
export function measureContrast(
  sample: HTMLElement,
  { id, component, state, rest, forcedColors }: { id: string; component: string; state: string; rest: HTMLElement | null; forcedColors: boolean },
): SampleContrast[] {
  const pairs = [...textPairs(sample), ...(!rest ? [] : state === "focus" ? focusPairs(sample, rest) : state === "error" ? errorPairs(sample, rest) : [])];
  return pairs.map((pair, index) => ({ ...judge({ ...pair, id: `${id}-${index}`, component, state }, { forcedColors }), basis: pair.basis }));
}

const looks = [
  "color", "background-color", "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
  "box-shadow", "outline-style", "outline-color", "outline-width", "text-decoration-line", "text-decoration-thickness", "opacity",
];

/** The painted look of a sample and its pseudo-elements, to tell whether a state changes anything. */
export const lookOf = (sample: HTMLElement) =>
  [...sample.querySelectorAll("*")].map((element) => ["", "::before", "::after"].map((pseudo) => {
    const style = getComputedStyle(element, pseudo || undefined);
    return looks.map((name) => style.getPropertyValue(name)).join();
  }).join("|")).join("\n");
