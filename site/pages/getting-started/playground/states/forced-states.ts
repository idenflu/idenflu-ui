/**
 * Shows a component in a state that only a pointer or a keyboard can produce. Every rule of the
 * loaded stylesheets that asks for such a state also accepts an attribute, in place, so its order
 * and specificity stay and the component paints exactly what its own CSS says. An element without
 * the attribute is not affected. Nothing here holds a color.
 */
const attribute = "data-preview-state";
export const forcedStatesSelector = (state: string) => `[${attribute}~="${state}"]`;

const pseudoClass = /:(hover|active|focus-visible|focus-within|focus)(?![\w-])/g;

/** button:hover becomes button:is(:hover, [data-preview-state~="hover"]), with the same specificity. */
export const acceptForcedStates = (selector: string) => selector.includes(attribute)
  ? selector
  : selector.replace(pseudoClass, (pseudo, state) => `:is(${pseudo}, ${forcedStatesSelector(state)})`);

const prepared = new WeakSet<CSSStyleSheet>();

function acceptIn(rules: CSSRuleList): boolean {
  let accepted = true;
  for (const rule of rules) {
    const style = rule as CSSStyleRule;
    if (style.selectorText) {
      const selector = acceptForcedStates(style.selectorText);
      if (selector !== style.selectorText) {
        style.selectorText = selector;
        accepted = style.selectorText.includes(attribute) && accepted;
      }
    }
    if ("cssRules" in rule) accepted = acceptIn(rule.cssRules as CSSRuleList) && accepted;
  }
  return accepted;
}

/** Returns false when the browser cannot change its rules, so a state is not shown as another. */
export function prepareForcedStates(): boolean {
  let accepted = true;
  for (const sheet of document.styleSheets) {
    if (prepared.has(sheet)) continue;
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue; // Another origin's sheet. The package and the site serve their own.
    }
    if (acceptIn(rules)) prepared.add(sheet);
    else accepted = false;
  }
  return accepted;
}

export type ForcedState = "hover" | "pressed" | "focus";
/** What the browser sets on the element and on its ancestors. A press happens under the pointer. */
const classes: Readonly<Record<ForcedState, readonly [own: string, ancestors: string]>> = {
  hover: ["hover", "hover"],
  pressed: ["hover active", "hover active"],
  focus: ["focus focus-visible focus-within", "focus-within"],
};

/** Puts the first element that matches target, inside the sample, in the state. */
export function forceState(sample: HTMLElement, target: string, state: ForcedState): boolean {
  const element = sample.querySelector(target);
  if (!element) return false;
  const [own, ancestors] = classes[state];
  element.setAttribute(attribute, own);
  for (let node = element.parentElement; node && node !== sample; node = node.parentElement) node.setAttribute(attribute, ancestors);
  return true;
}
