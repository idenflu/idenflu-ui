// Reads the custom properties that styles.css declares on the document root and
// evaluates their default values. The token documentation and tokens.json share it.
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentStyles } from './styles.mjs';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const themes = ['light', 'dark'];
const rootSelectors = new Map([
  [':root', { themes, specificity: 10 }],
  [':where(:root)', { themes, specificity: 0 }],
  [':root[data-theme="dark"]', { themes: ['dark'], specificity: 20 }],
  // Theme roles also apply to areas marked data-theme, so the nearest area wins; the root values are documented.
  [':where([data-theme="light"])', { themes: ['light'], specificity: 0 }],
  [':where([data-theme="dark"])', { themes: ['dark'], specificity: 0 }],
]);
/** Selectors whose declarations are root tokens; other rules hold component-scoped values. */
export const rootSelectorNames = new Set(rootSelectors.keys());

/**
 * Top-level rules with their selectors and own custom properties, in source order.
 * Blocks nested in a rule and rules inside at-rules hold conditional values, so they are left out.
 */
export function topLevelRules(css) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  let rule = null, depth = 0, parentheses = 0, start = 0;
  for (const match of source.matchAll(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[(){};]/g)) {
    const token = match[0];
    if (token === '(') parentheses += 1;
    else if (token === ')') parentheses -= 1;
    if (parentheses || !/^[{};]$/.test(token)) continue;
    const text = source.slice(start, match.index).trim();
    start = match.index + 1;
    if (token === '{') {
      if (depth === 0) {
        rule = text.startsWith('@') ? null : { selectors: text.split(/,(?![^()]*\))/).map(selector => selector.trim()), declarations: new Map() };
        if (rule) rules.push(rule);
      }
      depth += 1;
      continue;
    }
    const declaration = depth === 1 && rule ? text.match(/^(--[\w-]+)\s*:\s*([\s\S]+)$/) : null;
    if (declaration) rule.declarations.set(declaration[1], declaration[2]);
    if (token === '}') depth -= 1;
  }
  return rules;
}

/**
 * Collect custom properties from top-level root rules and apply the cascade per theme:
 * a :where() default loses to :root, and a later rule wins at equal specificity.
 * Each map keeps the order in which a name was first declared.
 */
export function rootTokens(css) {
  const winners = { light: new Map(), dark: new Map() };
  for (const { selectors, declarations } of topLevelRules(css)) {
    for (const selector of selectors) {
      const rule = rootSelectors.get(selector);
      if (!rule) continue;
      for (const [name, value] of declarations) {
        for (const theme of rule.themes) {
          const current = winners[theme].get(name);
          if (!current || rule.specificity >= current.specificity) winners[theme].set(name, { value, specificity: rule.specificity });
        }
      }
    }
  }
  return Object.fromEntries(themes.map(theme => [theme, new Map([...winners[theme]].map(([name, entry]) => [name, entry.value]))]));
}

/** The styles.css inputs that declare shared tokens, in bundle order. Component rules are excluded. */
export async function readStyleInputs(packageDirectory = packageRoot) {
  const paths = componentStyles.filter(path => path.startsWith('src/styles/'));
  return Promise.all(paths.map(async path => ({ path, css: await readFile(resolve(packageDirectory, path), 'utf8') })));
}

/** Root tokens of the styles.css inputs as one stylesheet, in bundle order. */
export async function readPublicStyleTokens(packageDirectory = packageRoot) {
  return (await readStyleInputs(packageDirectory)).map(input => input.css).join('\n');
}

// rem lengths resolve against the browser's default root font size.
export const rootFontSize = 16;

/** Thrown for syntax the evaluator does not compute. The token keeps its CSS text instead of a value. */
export class UnsupportedExpression extends Error {}
const unsupported = reason => new UnsupportedExpression(reason);

/** Substitute var() references like the browser does on the root, recording each name once in order. */
function substitute(tokens, text, references, chain) {
  let output = '';
  let index = 0;
  for (;;) {
    const start = text.indexOf('var(', index);
    if (start < 0) return output + text.slice(index);
    let depth = 0, end = start + 3, comma = -1;
    for (; end < text.length; end += 1) {
      if (text[end] === '(') depth += 1;
      else if (text[end] === ')' && --depth === 0) break;
      else if (text[end] === ',' && depth === 1 && comma < 0) comma = end;
    }
    if (end >= text.length) throw unsupported('unclosed var()');
    const name = text.slice(start + 4, comma < 0 ? end : comma).trim();
    if (!/^--[\w-]+$/.test(name)) throw unsupported(`invalid var() reference: ${name}`);
    let value;
    if (tokens.has(name)) {
      if (chain.includes(name)) throw new Error(`순환 토큰 참조: ${[...chain, name].join(' → ')}`);
      if (!references.includes(name)) references.push(name);
      value = substitute(tokens, tokens.get(name), references, [...chain, name]);
    } else if (comma >= 0) {
      value = substitute(tokens, text.slice(comma + 1, end), references, chain);
    } else {
      throw new Error(`정의하지 않은 토큰을 참조합니다: ${chain.at(-1)} → ${name}`);
    }
    // Spaces keep substituted tokens apart, as the browser substitutes token streams, not text.
    output += `${text.slice(index, start)} ${value.trim()} `;
    index = end + 1;
  }
}

function tokenize(text) {
  const tokens = [];
  let index = 0;
  while (index < text.length) {
    const rest = text.slice(index);
    const char = text[index];
    let match;
    if ((match = /^\s+/.exec(rest))) tokens.push({ type: 'space' });
    else if (char === '"' || char === "'") {
      const end = text.indexOf(char, index + 1);
      if (end < 0) throw unsupported('unclosed string');
      tokens.push({ type: 'string', value: text.slice(index + 1, end) });
      index = end + 1;
      continue;
    } else if ((match = /^#([\da-f]+)/i.exec(rest))) tokens.push({ type: 'hash', value: match[1] });
    else if ((match = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(%|[a-z]+)?/i.exec(rest))) {
      const unit = (match[1] ?? '').toLowerCase();
      tokens.push({ type: 'number', value: Number(match[0].slice(0, match[0].length - unit.length)), unit });
    } else if ((match = /^-{0,2}[a-z_][\w-]*(\()?/i.exec(rest))) {
      const name = match[0].replace(/\($/, '');
      tokens.push(match[1] ? { type: 'function', value: name.toLowerCase() } : { type: 'ident', value: name });
    } else if ('(),/*+-'.includes(char)) tokens.push({ type: 'delim', value: char });
    else throw unsupported(`unexpected character ${char}`);
    index += match ? match[0].length : 1;
  }
  return tokens;
}

/** Split tokens at depth 0 where the predicate matches. Function tokens open a level like "(". */
function splitTop(tokens, isSeparator) {
  const parts = [[]];
  let depth = 0;
  for (const token of tokens) {
    if (depth === 0 && isSeparator(token)) { parts.push([]); continue; }
    if (token.type === 'function' || (token.type === 'delim' && token.value === '(')) depth += 1;
    else if (token.type === 'delim' && token.value === ')') depth -= 1;
    parts.at(-1).push(token);
  }
  return parts;
}
const isComma = token => token.type === 'delim' && token.value === ',';
const trim = tokens => {
  let start = 0, end = tokens.length;
  while (start < end && tokens[start].type === 'space') start += 1;
  while (end > start && tokens[end - 1].type === 'space') end -= 1;
  return tokens.slice(start, end);
};

const dimension = px => ({ kind: 'dimension', value: px });
const number = value => ({ kind: 'number', value });
// Durations are kept in milliseconds, the unit motion tokens declare.
const duration = ms => ({ kind: 'duration', value: ms });
const isMath = value => ['dimension', 'number', 'percentage', 'duration'].includes(value.kind);

function arithmetic(left, operator, right) {
  if (!isMath(left) || !isMath(right)) throw unsupported(`${operator} with ${left.kind} and ${right.kind}`);
  if (operator === '+' || operator === '-') {
    if (left.kind !== right.kind) throw unsupported(`${left.kind} ${operator} ${right.kind}`);
    return { kind: left.kind, value: operator === '+' ? left.value + right.value : left.value - right.value };
  }
  if (operator === '*') {
    if (left.kind === 'number') return { kind: right.kind, value: left.value * right.value };
    if (right.kind === 'number') return { kind: left.kind, value: left.value * right.value };
    throw unsupported(`${left.kind} * ${right.kind}`);
  }
  if (right.kind !== 'number') throw unsupported(`${left.kind} / ${right.kind}`);
  if (right.value === 0) throw unsupported('division by zero');
  return { kind: left.kind, value: left.value / right.value };
}

/** Recursive descent over one component value: math functions, rgb(), color-mix() and hex colors. */
class Parser {
  constructor(tokens) { this.tokens = tokens; this.index = 0; }
  peek() { while (this.tokens[this.index]?.type === 'space') this.index += 1; return this.tokens[this.index]; }
  next() { const token = this.peek(); this.index += 1; return token; }
  expectClose() {
    const token = this.next();
    if (token?.type !== 'delim' || token.value !== ')') throw unsupported('expected )');
  }
  done() { return this.peek() === undefined; }
  sum() {
    let value = this.product();
    for (let token = this.peek(); token?.type === 'delim' && '+-'.includes(token.value); token = this.peek()) {
      this.next();
      value = arithmetic(value, token.value, this.product());
    }
    return value;
  }
  product() {
    let value = this.unit();
    for (let token = this.peek(); token?.type === 'delim' && '*/'.includes(token.value); token = this.peek()) {
      this.next();
      value = arithmetic(value, token.value, this.unit());
    }
    return value;
  }
  /** Tokens of the arguments up to the matching ")", which is consumed. */
  argumentTokens() {
    const start = this.index;
    let depth = 1;
    for (; this.index < this.tokens.length; this.index += 1) {
      const token = this.tokens[this.index];
      if (token.type === 'function' || (token.type === 'delim' && token.value === '(')) depth += 1;
      else if (token.type === 'delim' && token.value === ')' && --depth === 0) break;
    }
    if (depth !== 0) throw unsupported('unclosed function');
    return this.tokens.slice(start, this.index++);
  }
  unit() {
    const token = this.next();
    if (!token) throw unsupported('missing value');
    if (token.type === 'number') {
      if (token.unit === '') return number(token.value);
      if (token.unit === 'px') return dimension(token.value);
      if (token.unit === 'rem') return dimension(token.value * rootFontSize);
      if (token.unit === 'ms') return duration(token.value);
      if (token.unit === 's') return duration(token.value * 1000);
      if (token.unit === '%') return { kind: 'percentage', value: token.value };
      throw unsupported(`unit ${token.unit}`);
    }
    if (token.type === 'hash') return hexColor(token.value);
    if (token.type === 'ident' && token.value.toLowerCase() === 'transparent') return { kind: 'color', channels: [0, 0, 0], alpha: 0 };
    if (token.type === 'delim' && token.value === '(') {
      const value = this.sum();
      this.expectClose();
      return value;
    }
    if (token.type !== 'function') throw unsupported(`${token.type} ${token.value ?? ''}`.trim());
    if (token.value === 'calc') {
      const value = this.sum();
      this.expectClose();
      return value;
    }
    const args = splitTop(this.argumentTokens(), isComma).map(trim);
    if (['min', 'max', 'clamp'].includes(token.value)) return compare(token.value, args.map(part => evaluateComponent(part)));
    if (token.value === 'rgb' || token.value === 'rgba') return rgbColor(args);
    if (token.value === 'color-mix') return mixColor(args);
    throw unsupported(`${token.value}()`);
  }
}

function evaluateComponent(tokens) {
  const parser = new Parser(tokens);
  const value = parser.sum();
  if (!parser.done()) throw unsupported('more than one value');
  return value;
}

function compare(name, values) {
  if (!values.length || (name === 'clamp' && values.length !== 3)) throw unsupported(`${name}() arguments`);
  const kind = values[0].kind;
  if (!['dimension', 'number', 'duration'].includes(kind) || values.some(value => value.kind !== kind)) throw unsupported(`${name}() with mixed values`);
  const numbers = values.map(value => value.value);
  if (name === 'min') return { kind, value: Math.min(...numbers) };
  if (name === 'max') return { kind, value: Math.max(...numbers) };
  return { kind, value: Math.max(numbers[0], Math.min(numbers[1], numbers[2])) };
}

function hexColor(hex) {
  if (![3, 4, 6, 8].includes(hex.length)) throw unsupported(`#${hex}`);
  const digits = hex.length <= 4 ? [...hex].map(digit => digit + digit) : hex.match(/../g);
  const [r, g, b, a = 'ff'] = digits.map(pair => pair.toLowerCase());
  return { kind: 'color', channels: [r, g, b].map(pair => parseInt(pair, 16)), alpha: parseInt(a, 16) / 255 };
}

function rgbColor(args) {
  // Legacy syntax separates channels with commas; modern syntax uses spaces and "/ alpha".
  let parts;
  if (args.length > 1) parts = args;
  else {
    const [channels, alpha, ...extra] = splitTop(args[0], token => token.type === 'delim' && token.value === '/').map(trim);
    if (extra.length) throw unsupported('rgb() alpha');
    parts = [...splitTop(channels, token => token.type === 'space').map(trim).filter(part => part.length), ...(alpha ? [alpha] : [])];
  }
  if (parts.length < 3 || parts.length > 4) throw unsupported('rgb() arguments');
  const values = parts.map(part => evaluateComponent(part));
  const channels = values.slice(0, 3).map(value => {
    if (value.kind === 'number') return Math.min(255, Math.max(0, value.value));
    if (value.kind === 'percentage') return Math.min(255, Math.max(0, value.value * 2.55));
    throw unsupported('rgb() channel');
  });
  const alphaValue = values[3] ?? number(1);
  if (!['number', 'percentage'].includes(alphaValue.kind)) throw unsupported('rgb() alpha');
  const alpha = Math.min(1, Math.max(0, alphaValue.kind === 'percentage' ? alphaValue.value / 100 : alphaValue.value));
  return { kind: 'color', channels, alpha };
}

/** color-mix() in sRGB with premultiplied alpha, as CSS Color 5 defines it. */
function mixColor(args) {
  if (args.length !== 3) throw unsupported('color-mix() arguments');
  const space = args[0].filter(token => token.type !== 'space').map(token => token.value).join(' ');
  if (space !== 'in srgb') throw unsupported(`color-mix(${space})`);
  const items = args.slice(1).map(part => {
    const pieces = splitTop(part, token => token.type === 'space').map(trim).filter(piece => piece.length);
    let color, percentage;
    for (const piece of pieces) {
      const value = evaluateComponent(piece);
      if (value.kind === 'color' && !color) color = value;
      else if (value.kind === 'percentage' && percentage === undefined) percentage = value.value;
      else throw unsupported('color-mix() color');
    }
    if (!color) throw unsupported('color-mix() color');
    return { color, percentage };
  });
  let [p1, p2] = items.map(item => item.percentage);
  if (p1 === undefined && p2 === undefined) p1 = p2 = 50;
  else if (p1 === undefined) p1 = 100 - p2;
  else if (p2 === undefined) p2 = 100 - p1;
  const total = p1 + p2;
  if (p1 < 0 || p2 < 0 || total <= 0) throw unsupported('color-mix() percentages');
  const [w1, w2] = [p1 / total, p2 / total];
  const [first, second] = items.map(item => item.color);
  const alpha = first.alpha * w1 + second.alpha * w2;
  const channels = alpha === 0 ? [0, 0, 0] : first.channels.map((channel, index) =>
    (channel * first.alpha * w1 + second.channels[index] * second.alpha * w2) / alpha);
  return { kind: 'color', channels, alpha: alpha * Math.min(1, total / 100) };
}

/** Parse a font-family list into its CSS text, quoting names that were quoted. */
function fontFamily(tokens) {
  const families = splitTop(tokens, isComma).map(trim).map(part => {
    if (part.length === 1 && part[0].type === 'string') return JSON.stringify(part[0].value);
    if (part.length && part.every(token => token.type === 'ident' || token.type === 'space')) {
      return part.filter(token => token.type === 'ident').map(token => token.value).join(' ');
    }
    throw unsupported('font-family value');
  });
  return { kind: 'fontFamily', value: families.join(', ') };
}

const lengthOf = value => {
  if (value.kind === 'dimension') return value.value;
  // A unitless zero is a valid length, as in "0 4px 16px".
  if (value.kind === 'number' && value.value === 0) return 0;
  throw unsupported(`${value.kind} is not a length`);
};

/**
 * A box-shadow list: each layer has offsets, optional blur and spread, and a color.
 * Layers without a color would use currentcolor, which depends on the element.
 */
function shadowList(tokens) {
  if (tokens.length === 1 && tokens[0].type === 'ident' && tokens[0].value.toLowerCase() === 'none') return { kind: 'shadow', layers: [] };
  const layers = splitTop(tokens, isComma).map(trim).map(layer => {
    const pieces = splitTop(layer, token => token.type === 'space').map(trim).filter(piece => piece.length);
    let inset = false, color;
    const lengths = [];
    for (const piece of pieces) {
      if (piece.length === 1 && piece[0].type === 'ident' && piece[0].value.toLowerCase() === 'inset' && !inset) { inset = true; continue; }
      const value = evaluateComponent(piece);
      if (value.kind === 'color' && !color) color = value;
      else lengths.push(lengthOf(value));
    }
    if (lengths.length < 2 || lengths.length > 4) throw unsupported('box-shadow lengths');
    if (!color) throw unsupported('box-shadow without a color uses currentcolor');
    const [offsetX, offsetY, blur = 0, spread = 0] = lengths;
    if (blur < 0) throw unsupported('negative box-shadow blur');
    return { inset, offsetX, offsetY, blur, spread, color };
  });
  return { kind: 'shadow', layers };
}

const easingKeywords = new Set(['ease', 'ease-in', 'ease-out', 'ease-in-out', 'linear', 'step-start', 'step-end']);

/** A transition timing function: a keyword or cubic-bezier(). Other functions keep their CSS text. */
function easing(tokens) {
  const [token, ...rest] = tokens;
  if (token?.type === 'ident' && !rest.length) {
    const keyword = token.value.toLowerCase();
    if (easingKeywords.has(keyword)) return { kind: 'easing', value: keyword };
    throw unsupported(`easing ${token.value}`);
  }
  if (token?.type !== 'function') throw unsupported('easing value');
  if (token.value !== 'cubic-bezier') throw unsupported(`${token.value}()`);
  const parser = new Parser(tokens.slice(1));
  const args = splitTop(parser.argumentTokens(), isComma).map(trim);
  if (!parser.done()) throw unsupported('more than one value');
  const points = args.map(part => evaluateComponent(part));
  if (points.length !== 4 || points.some(point => point.kind !== 'number')) throw unsupported('cubic-bezier() arguments');
  if ([points[0], points[2]].some(point => point.value < 0 || point.value > 1)) throw unsupported('cubic-bezier() x outside 0 to 1');
  return { kind: 'easing', value: `cubic-bezier(${points.map(point => round(point.value)).join(', ')})` };
}

const round = value => Math.round(value * 1e6) / 1e6 + 0;
const hexPair = channel => Math.round(channel).toString(16).padStart(2, '0').toUpperCase();

/**
 * A JSON value: #RRGGBB for opaque colors, rgba() otherwise; px for dimensions, ms for
 * durations; shadow layers as px offsets with a formatted color.
 */
export function formatValue(value) {
  if (value.kind === 'color') {
    // Weighted alphas such as 0.65 + 0.35 can miss 1 by a rounding error.
    const alpha = round(value.alpha);
    if (alpha === 1) return `#${value.channels.map(hexPair).join('')}`;
    return `rgba(${value.channels.map(channel => Math.round(channel)).join(', ')}, ${alpha})`;
  }
  if (value.kind === 'dimension' || value.kind === 'number' || value.kind === 'duration') return round(value.value);
  if (value.kind === 'shadow') {
    return value.layers.map(layer => ({
      inset: layer.inset, offsetX: round(layer.offsetX), offsetY: round(layer.offsetY),
      blur: round(layer.blur), spread: round(layer.spread), color: formatValue(layer.color),
    }));
  }
  return value.value;
}

// The value kinds each expectation accepts. A length also accepts a unitless zero.
const expectedKinds = {
  color: ['color'],
  math: ['dimension', 'number'],
  length: ['dimension'],
  duration: ['duration'],
  number: ['number'],
};

/**
 * Evaluate one token for a theme. `expect` is "color", "math" (dimension or number),
 * "length", "duration", "number", "fontFamily", "shadow" or "easing". The CSS text and
 * every referenced token are kept; a value is computed only when the evaluator supports
 * the whole expression, otherwise `reason` explains why.
 */
export function evaluateToken(tokens, name, expect) {
  const css = tokens.get(name);
  if (css === undefined) throw new Error(`토큰이 없습니다: ${name}`);
  const references = [];
  const text = substitute(tokens, css, references, [name]);
  const result = { css: css.replace(/\s+/g, ' '), references };
  try {
    const parsed = trim(tokenize(text));
    let value = expect === 'fontFamily' ? fontFamily(parsed)
      : expect === 'shadow' ? shadowList(parsed)
      : expect === 'easing' ? easing(parsed)
      : evaluateComponent(parsed);
    if (expect === 'length' && value.kind === 'number' && value.value === 0) value = dimension(0);
    const kinds = expectedKinds[expect];
    if (kinds && !kinds.includes(value.kind)) {
      throw unsupported(`${value.kind} is not ${expect === 'math' ? 'a dimension or number' : `a ${kinds.join(' or ')}`}`);
    }
    return { type: value.kind, value: formatValue(value), ...result };
  } catch (error) {
    if (!(error instanceof UnsupportedExpression)) throw error;
    return { type: null, value: null, ...result, reason: error.message };
  }
}
