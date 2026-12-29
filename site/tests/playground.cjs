const {expect} = require('@playwright/test');

const views = {tag: ['@mobile', '@theme']};
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

/** The props editors of each component document. A new editor is added here to have its code run. */
const documentEditors = {
  selection: ['Checkbox', 'Radio', 'Switch'], 'date-picker': ['DatePicker', 'DateRangePicker'], 'file-upload': ['FileUpload'],
  'filter-bar': ['FilterBar'], 'number-fields': ['NumberField'], select: ['Select', 'SearchSelect', 'MultiSelect'],
  'text-fields': ['TextField', 'TextArea'],
  buttons: ['Button'], 'icon-button': ['IconButton'], link: ['Link'], badge: ['Badge'],
  charts: ['BarChart', 'LineChart', 'ComboChart', 'PieChart', 'ProportionBar', 'Sparkline'],
  chips: ['Chip'], 'data-grid': ['DataGrid'], 'gantt-chart': ['GanttChart'], 'kanban-board': ['KanbanBoard'],
  'description-list': ['DescriptionList'], typography: ['Heading', 'Text', 'Caption'], table: ['Table'], 'tree-grid': ['TreeGrid'],
  alert: ['Alert'], spinner: ['Spinner'], dialog: ['Dialog', 'ConfirmDialog'], drawer: ['Drawer'], tabs: ['Tabs'],
};
const sectionId = name => name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase() + '-playground';

function editor(page, name) {
  const root = page.getByRole('group', {name: `${name} 조합 편집기`, exact: true});
  const code = root.getByRole('region', {name: `${name} 조합 코드`, exact: true});
  const press = async (label, key = 'Enter') => {
    const button = root.getByRole('button', {name: label, exact: true});
    await button.focus();
    await button.press(key);
  };
  return {
    root,
    code,
    preview: root.getByRole('region', {name: `${name} 미리보기`, exact: true}),
    option: (prop, value) => root.getByRole('group', {name: prop, exact: true}).getByRole('button', {name: value, exact: true}),
    async choose(prop, value) {
      const option = this.option(prop, value);
      await option.focus();
      await option.press('Enter');
      await expect(option).toHaveAttribute('aria-pressed', 'true');
    },
    async toggle(prop, checked = true) {
      const control = root.getByRole('switch', {name: prop, exact: true});
      await control.focus();
      await control.press('Space');
      await expect(control).toBeChecked({checked});
    },
    /** Home gives the narrowest example, End the widest. */
    async resize(key) {
      const handle = root.getByRole('separator', {name: `${name} 미리보기 너비`, exact: true});
      await handle.focus();
      await handle.press(key);
      const limit = await handle.getAttribute(key === 'Home' ? 'aria-valuemin' : 'aria-valuemax');
      await expect(handle).toHaveAttribute('aria-valuenow', limit);
    },
    async copy() {
      await press('코드 복사', 'Space');
      await expect(root.getByText('코드를 복사했습니다.', {exact: true})).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await code.textContent());
    },
    async link() {
      await press('링크 복사');
      await expect(root.getByText('링크를 복사했습니다.', {exact: true})).toBeVisible();
      return page.evaluate(() => navigator.clipboard.readText());
    },
    async reset() {
      await press('기본값으로 되돌리기');
      await expect(root.getByText('기본값입니다.', {exact: true})).toBeVisible();
      await expect(root.getByRole('button', {name: '기본값으로 되돌리기', exact: true})).toBeFocused();
    },
  };
}

async function open(page, context, route, name) {
  const id = sectionId(name);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(`/index.html#/components/${route}?section=${id}-title`);
  await expect(page.locator(`#${id}-title`)).toBeFocused();
  return editor(page, name);
}

/** What the preview shows, whatever ids React gave it. */
const markup = preview => preview.evaluate(element => {
  // Scroll measurements can write style and data-native-scrollbars in either order.
  // Sort on a detached copy so the comparison still covers every attribute and child.
  const copy = element.cloneNode(true);
  for (const child of copy.querySelectorAll('*')) {
    // A live element keeps the order its declarations were written in; a new one gets that of the component.
    const style = child.getAttribute('style');
    if (style) child.setAttribute('style', style.split(/;\s*/).filter(Boolean).sort().join('; '));
    for (const name of child.getAttributeNames().sort()) {
      const attribute = child.removeAttributeNode(child.getAttributeNode(name));
      child.setAttributeNodeNS(attribute);
    }
  }
  return copy.innerHTML.replace(/_r_\w+_/g, 'id');
});

/** Replaces the whole text, as pasting over it does. */
const write = async (page, editor, code) => {
  await editor.focus();
  await page.keyboard.press('ControlOrMeta+A');
  await editor.evaluate((node, text) => {
    const data = new DataTransfer();
    data.setData('text/plain', text);
    node.dispatchEvent(new ClipboardEvent('paste', {clipboardData: data, bubbles: true, cancelable: true}));
  }, code);
};

module.exports = {documentEditors, editor, markup, open, noOverflow, sectionId, views, write};
