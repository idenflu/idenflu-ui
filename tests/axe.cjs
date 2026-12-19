const { readFileSync } = require('node:fs');

const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const axeVersion = require('axe-core/package.json').version;

/**
 * Reviewed axe results that are not defects. Each entry names the rule, why
 * the result is accepted, an in-page predicate (see `predicates` below) that
 * must match the reported element and the checks that reach it (`docs` for
 * documentation routes, `package` for the package-only sample). Each check
 * fails when one of its entries no longer matches anything, so stale
 * exceptions are removed.
 */
const axeExceptions = [
  {
    id: 'inactive-control-contrast',
    rule: 'color-contrast',
    match: 'inactive',
    reason: 'WCAG 1.4.3 excludes text of inactive controls: the disabled FileUpload trigger and the disabled Slider value.',
    checks: ['docs', 'package'],
  },
  {
    id: 'page-number-name',
    rule: 'label-content-name-mismatch',
    match: 'pageNumber',
    reason: 'Page buttons show "1" and are named "1페이지". The name starts with the visible number; axe does not split the attached Korean unit noun.',
    checks: ['docs', 'package'],
  },
  {
    id: 'calendar-day-name',
    rule: 'label-content-name-mismatch',
    match: 'calendarDay',
    reason: 'Calendar day buttons show "1" and are named "2026년 12월 1일" so the month and year are announced. The visible number is followed by the Korean unit noun 일, which axe does not split.',
    checks: ['package'],
  },
  {
    id: 'icon-card-name',
    rule: 'label-content-name-mismatch',
    match: 'iconCard',
    reason: 'Icon catalog cards are named after their first visible line, the icon name. The component name and Korean usage below it are supplementary text.',
    checks: ['docs'],
  },
];

/**
 * axe reports color-contrast as incomplete when it cannot compute the
 * background: another element covers the text (sticky headers, scroll areas),
 * the text is a single glyph or sits on an image, gradient or pseudo element.
 * Those need a manual review and are counted by axe reason, not failed.
 */
const reviewOnlyIncomplete = ['color-contrast'];

async function injectAxe(page) {
  if (!await page.evaluate(() => typeof window.axe === 'object')) await page.addScriptTag({ content: axeSource });
}

const contextOf = (include, exclude) => include
  ? { include: [include], exclude: exclude.map(selector => [selector]) }
  : { exclude: exclude.map(selector => [selector]) };

/**
 * Runs axe-core in the current page and returns violations and incomplete
 * results reduced to rule, impact and target selectors.
 */
async function runAxe(page, { include, exclude = [], rules = {} } = {}) {
  await injectAxe(page);
  return page.evaluate(async ({ context, rules }) => {
    const result = await window.axe.run(context, {
      resultTypes: ['violations', 'incomplete'],
      rules: Object.fromEntries(Object.entries(rules).map(([id, enabled]) => [id, { enabled }])),
    });
    const summarize = list => list.map(rule => ({
      id: rule.id,
      impact: rule.impact,
      targets: rule.nodes.map(node => node.target.join(' ')),
    })).sort((a, b) => a.id.localeCompare(b.id));
    return { violations: summarize(result.violations), incomplete: summarize(result.incomplete) };
  }, { context: contextOf(include, exclude), rules });
}

/**
 * Runs axe and separates results into unexpected violations, incomplete
 * results that need a fix, accepted exceptions and review-only counts.
 */
async function auditAxe(page, { include, exclude = [] } = {}) {
  await injectAxe(page);
  return page.evaluate(async ({ context, exceptions, reviewOnly }) => {
    const predicates = {
      inactive: element => {
        if (element.closest('[aria-disabled="true"], .is-disabled, fieldset:disabled')) return true;
        if (element.matches('output') && element.htmlFor.length)
          return [...element.htmlFor].every(id => document.getElementById(id)?.disabled === true);
        const control = element.closest('.idsFileUpload-trigger, .idsField-root')?.querySelector('input:not([type="hidden"])');
        return control?.disabled === true;
      },
      pageNumber: element => element.matches('.idsPagination-button')
        && element.getAttribute('aria-label') === `${element.textContent.trim()}페이지`,
      calendarDay: element => {
        const day = element.textContent.trim();
        return element.matches('.idsDatePicker-day') && /^\d+$/.test(day)
          && new RegExp(`(^|\\s)${day}일$`).test(element.getAttribute('aria-label'));
      },
      iconCard: element => {
        const first = element.querySelector('span:not([aria-hidden])')?.textContent.trim();
        return element.matches('.site-icon-card') && !!first && element.getAttribute('aria-label').startsWith(`${first} `);
      },
    };
    const result = await window.axe.run(context, { resultTypes: ['violations', 'incomplete'], elementRef: true });
    const unexpected = [], accepted = {}, incomplete = [], reviewReasons = {};
    let reviewCount = 0;
    for (const rule of result.violations) {
      const targets = [];
      for (const node of rule.nodes) {
        const exception = exceptions.find(entry => entry.rule === rule.id && predicates[entry.match](node.element));
        if (exception) accepted[exception.id] = (accepted[exception.id] ?? 0) + 1;
        else targets.push(node.target.join(' '));
      }
      if (targets.length) unexpected.push({ id: rule.id, impact: rule.impact, help: rule.help, targets });
    }
    for (const rule of result.incomplete) {
      if (reviewOnly.includes(rule.id)) {
        reviewCount += rule.nodes.length;
        for (const node of rule.nodes) {
          const reason = node.any.find(check => check.data?.messageKey)?.data.messageKey ?? 'other';
          reviewReasons[reason] = (reviewReasons[reason] ?? 0) + 1;
        }
      }
      else incomplete.push({ id: rule.id, help: rule.help, targets: rule.nodes.map(node => node.target.join(' ')) });
    }
    return { unexpected, incomplete, accepted, reviewCount, reviewReasons };
  }, { context: contextOf(include, exclude), exceptions: axeExceptions.map(({ id, rule, match }) => ({ id, rule, match })), reviewOnly: reviewOnlyIncomplete });
}

module.exports = { runAxe, auditAxe, axeExceptions, axeVersion };
