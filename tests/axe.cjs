const { readFileSync } = require('node:fs');

const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const axeVersion = require('axe-core/package.json').version;

/**
 * Runs axe-core in the current page and returns violations and incomplete
 * results reduced to rule, impact and target selectors, so a failure message
 * names the route-independent rule and the element to inspect.
 */
async function runAxe(page, { include, exclude = [], rules = {}, tags } = {}) {
  if (!await page.evaluate(() => typeof window.axe === 'object')) await page.addScriptTag({ content: axeSource });
  return page.evaluate(async ({ include, exclude, rules, tags }) => {
    const context = include ? { include: [include], exclude: exclude.map(selector => [selector]) } : { exclude: exclude.map(selector => [selector]) };
    const result = await window.axe.run(context, {
      resultTypes: ['violations', 'incomplete'],
      rules: Object.fromEntries(Object.entries(rules).map(([id, enabled]) => [id, { enabled }])),
      ...(tags ? { runOnly: { type: 'tag', values: tags } } : {}),
    });
    const summarize = list => list.map(rule => ({
      id: rule.id,
      impact: rule.impact,
      targets: rule.nodes.map(node => node.target.join(' ')),
    })).sort((a, b) => a.id.localeCompare(b.id));
    return { violations: summarize(result.violations), incomplete: summarize(result.incomplete) };
  }, { include, exclude, rules, tags });
}

module.exports = { runAxe, axeVersion };
