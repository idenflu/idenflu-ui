const {test, expect} = require('@playwright/test');
const routes = require('./routes.json');
const index = require('./dist/search-index.json');

// Exercise the actual contents links, including sections whose IDs are assigned by the shell.
// A source-only fixture cannot catch page-specific numbering, title or composition changes.
test('every searchable heading in the rendered contents has a matching index entry', async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const mismatches = [];
  let count = 0;
  for (const {route} of routes) {
    await page.goto('/index.html#/' + route);
    await page.locator(`.route-view[data-route="${route}"]`).waitFor();
    const entries = index.filter(item => item.route === route);
    const {links, stale} = await page.evaluate(async items => {
      // Wait for the document shell to collect and number its rendered headings.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const links = [...document.querySelectorAll('main .docs-toc nav a')].map(link => ({
        title: link.textContent.trim(),
        id: new URLSearchParams(link.hash.split('?')[1]).get('section'),
      }));
      const stale = items.filter(({section}) =>
        !document.getElementById(section) && !document.getElementById(section + '-title'));
      return {links, stale};
    }, entries);
    for (const {title, id} of links) {
      if (title === 'React 사용 예시') continue;
      count++;
      const entry = entries.find(({section}) => id === section || id === section + '-title');
      // A runtime count (e.g. the number of icon pairs) can follow the indexed title.
      if (!entry?.title || !title.startsWith(entry.title)) {
        mismatches.push({route, id, title, indexed:entry?.title});
      }
    }
    for (const {section} of stale) mismatches.push({route, stale:section});
  }
  expect(count).toBeGreaterThan(0);
  expect(mismatches).toEqual([]);
  expect(errors).toEqual([]);
});
