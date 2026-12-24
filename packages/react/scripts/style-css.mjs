// Preserve offsets for diagnostics. Delimiters inside strings and functions
// (including data URLs, commas in :is(), and steps()) are not rule boundaries.
function* parts(text, delimiters) {
  let start = 0, depth = 0;
  for (const match of text.matchAll(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\\.|[()[\]{};,\s]/g)) {
    const token = match[0];
    if (token === '(' || token === '[') depth++;
    if (token === ')' || token === ']') depth--;
    if (depth || !delimiters.test(token)) continue;
    const raw = text.slice(start, match.index);
    yield { text: raw.trim(), offset: start + raw.length - raw.trimStart().length, token };
    start = match.index + 1;
  }
  const raw = text.slice(start);
  yield { text: raw.trim(), offset: start + raw.length - raw.trimStart().length };
}

export const cssClasses = selector => selector.matchAll(/\.([_a-zA-Z-][\w-]*)/g);

export function cssBlocks(text) {
  const source = text.replace(/\/\*[\s\S]*?\*\//g, comment => ' '.repeat(comment.length));
  const stack = [], blocks = [];
  for (const { text: header, offset, token } of parts(source, /[{};]/)) {
    const parent = stack.at(-1);
    if (token === '{' || (token === ';' && /^@layer\b/i.test(header))) {
      const keyframes = parent?.keyframes || /^@(?:-webkit-)?keyframes\b/i.test(header);
      const block = {
        header, offset, keyframes, declarations: [],
        parent: parent?.header.startsWith('@') ? parent.parent : parent,
      };
      blocks.push(block);
      if (token === '{') stack.push(block);
    } else {
      const colon = header.indexOf(':');
      if (parent && colon > 0) parent.declarations.push({
        name: header.slice(0, colon).trim(), value: header.slice(colon + 1).trim(),
        offset, valueOffset: offset + colon + 1 + header.slice(colon + 1).search(/\S/),
      });
      if (token === '}') stack.pop();
    }
  }
  return blocks;
}

const animationKeyword = /^(none|inherit|initial|unset|revert|revert-layer)$/i;
const shorthandKeyword = /^(infinite|normal|reverse|alternate(-reverse)?|forwards|backwards|both|running|paused|linear|ease(-in|-out|-in-out)?|step-start|step-end|auto)$/i;
export function* animationNames({ name, value, valueOffset }) {
  if (!/^(?:-webkit-)?animation(?:-name)?$/i.test(name)) return;
  for (const { text, offset } of parts(value, /[\s,]/)) {
    if (!text || animationKeyword.test(text) || text.includes('(') ||
        /^[-+]?(?:\d*\.)?\d+(?:m?s)?$/i.test(text) || text.startsWith('!')) continue;
    if (!name.endsWith('-name') && shorthandKeyword.test(text)) continue;
    yield { name: text.replace(/^['"]|['"]$/g, ''), offset: valueOffset + offset };
  }
}

// In this budget pseudo-elements have the same target on both sides of
// an override (.brand::before vs .idsButton-root::before).
const state = /^(?::(?:disabled|checked|indeterminate|invalid|read-only|open|popover-open|focus(?:-visible|-within)?)|\[(?:disabled|readonly|open|(?:aria|data)-(?:busy|current|disabled|expanded|invalid|pressed|readonly|selected|checked|open|loading|error))\b)/;
function specificity(selector, parent) {
  let weight = 0, hasState = false;
  const tokens = selector.matchAll(/\[[^\]]*\]|::?[\w-]+\(?|[.#]?[\w-]+|[&()]/g);
  function read() {
    for (const [token] of tokens) {
      if (token === ')') return;
      if (token.endsWith('(')) {
        // Analyze the argument list separately. Ignore :where(), take the
        // maximum for :has(), :is() and :not(), and count other pseudo-classes.
        let end = tokens.next(), depth = 1;
        const start = end.value?.index ?? selector.length;
        while (!end.done) {
          if (end.value[0].endsWith('(')) depth++;
          if (end.value[0] === ')' && --depth === 0) break;
          end = tokens.next();
        }
        if (token === ':where(') continue;
        const inner = selector.slice(start, end.value?.index);
        const alternatives = /^(?::is|:not|:has)\($/.test(token);
        if (!alternatives) weight += 100;
        if (alternatives || /\sof\s/.test(inner)) {
          const args = alternatives ? inner : inner.split(/\sof\s/).at(-1);
          const options = [...parts(args, /,/)].map(part => specificity(part.text, parent));
          weight += Math.max(...options.map(option => option.weight));
          if (token !== ':not(') hasState ||= options.every(option => option.hasState);
        }
      } else if (token === '&') {
        weight += parent.weight;
        hasState ||= parent.hasState;
      } else if (!token.startsWith('::')) {
        weight += token[0] === '#' ? 10000 : /^[.[:]/.test(token) ? 100 : 1;
        hasState ||= state.test(token);
      }
    }
  }
  read();
  return { weight, hasState };
}

export function selectorWeights(block) {
  const parent = block.parent?.weight ?? { weight: 0, hasState: false };
  const options = [...parts(block.header, /,/)].map(({ text, offset }) => {
    const nested = block.parent && !text.includes('&') ? '& ' + text : text;
    const { weight, hasState } = specificity(nested, parent);
    return { text, offset: block.offset + offset, weight, hasState, limit: hasState ? 200 : 100 };
  });
  block.weight = {
    weight: Math.max(...options.map(option => option.weight)),
    hasState: options.every(option => option.hasState),
  };
  return options;
}
