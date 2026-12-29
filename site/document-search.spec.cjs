const {test,expect}=require('@playwright/test');
const {openDocumentSearch}=require('./document-search.helper.cjs');
const routes=require('./routes.json');

const noOverflow=page=>page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);

test('the top bar opens document search independently of the menu filter with a button, / and Ctrl+K',{tag:['@mobile','@theme']},async({page,isMobile})=>{
  await page.goto('/index.html#/components/card');
  const trigger=page.getByRole('button',{name:'문서 검색',exact:true});
  await expect(trigger).toBeInViewport();
  const dialog=page.getByRole('dialog',{name:'문서 검색',exact:true});
  const input=dialog.getByRole('combobox',{name:'문서 검색',exact:true});
  if(isMobile)await page.getByRole('button',{name:'메뉴',exact:true}).click();
  const filter=page.getByRole('searchbox',{name:'메뉴 필터'});
  await filter.press('/');
  await expect(filter).toHaveValue('/');
  await expect(dialog).toBeHidden();
  if(isMobile)await page.getByRole('dialog',{name:'문서 메뉴'}).getByRole('button',{name:'메뉴 닫기'}).click();
  for(const open of [()=>trigger.click(),()=>page.keyboard.press('/'),()=>page.keyboard.press('Control+k')]){
    await trigger.focus();
    await open();
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('');
    // Without a query every document is listed under the menu's headings.
    await expect(dialog.getByRole('group',{name:'Components / 입력',exact:true}).getByRole('option')).toHaveCount(routes.filter(item=>item.group==='Components / 입력').length);
    expect(await noOverflow(page)).toBe(true);
    await input.fill('카드');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page).toHaveURL(/#\/components\/card$/);
  }
});

test('typing / in an input and a page example keep their own keys',async({page})=>{
  await page.goto('/index.html#/components/command-palette');
  const example=page.locator('#command-palette-search').getByRole('combobox');
  await example.focus();
  await page.keyboard.press('/');
  await expect(example).toHaveValue('/');
  const search=page.getByRole('dialog',{name:'문서 검색',exact:true});
  await expect(search).toBeHidden();
  await page.locator('#doc-title').focus();
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog',{name:'빠른 검색',exact:true})).toBeVisible();
  await expect(search).toBeHidden();
  await page.keyboard.press('/');
  await expect(search).toBeHidden();
});

test('Charts is marked as experimental in the menu and search results',{tag:['@mobile','@theme']},async({page,isMobile})=>{
  await page.goto('/index.html#/components/card');
  const {input,documents}=await openDocumentSearch(page);
  await input.fill('차트');
  await expect(documents.first()).toHaveAccessibleName('Charts 실험');
  await input.press('Enter');
  await expect(page).toHaveURL(/#\/components\/charts$/);
  await expect(page.getByRole('heading',{name:'Charts',level:1})).toBeFocused();
  if(isMobile)await page.getByRole('button',{name:'메뉴',exact:true}).click();
  const entry=page.getByRole('treeitem',{name:'Charts 실험',exact:true});
  await expect(entry).toHaveAttribute('href','#/components/charts');
  await expect(entry).toHaveAttribute('aria-current','page');
});

test('experimental components are marked in the menu and open from their Korean names',{tag:['@mobile','@theme']},async({page,isMobile})=>{
  await page.goto('/index.html#/components/card');
  for(const [query,title,route] of [
    ['칸반','KanbanBoard','kanban-board'],['간트','GanttChart','gantt-chart'],
    ['트랜스퍼리스트','TransferList','transfer-list'],['리치텍스트 에디터','RichTextEditor','rich-text-editor'],
  ]) {
    const {input,documents}=await openDocumentSearch(page);
    await input.fill(query);
    await expect(documents.first()).toHaveAccessibleName(`${title} 실험`);
    await input.press('Enter');
    await expect(page).toHaveURL(url=>url.hash===`#/components/${route}`);
    await expect(page.getByRole('heading',{name:title,level:1})).toBeFocused();
    await expect(page.locator('.doc-description')).toContainText('실험 단계의');
    await expect(page.locator('main .idsAlert-root').filter({hasText:'실험 단계의'})).toBeVisible();
    if(isMobile)await page.getByRole('button',{name:'메뉴',exact:true}).click();
    const entry=page.getByRole('treeitem',{name:`${title} 실험`,exact:true});
    await expect(entry).toHaveAttribute('href',`#/components/${route}`);
    await expect(entry).toHaveAttribute('aria-current','page');
    if(isMobile)await page.keyboard.press('Escape');
  }
  // Charts was experimental first and stays in front; the others follow the menu.
  const {input,documents}=await openDocumentSearch(page);
  await input.fill('실험');
  const marked=routes.filter(item=>item.previewLabel==='실험').map(item=>item.title);
  await expect(documents).toHaveCount(marked.length);
  for(const [index,title] of ['Charts',...marked.filter(title=>title!=='Charts')].entries())
    await expect(documents.nth(index)).toHaveAccessibleName(`${title} 실험`);
});

test('numbered DataGrid examples open at the heading and retain a shareable address',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/overview');
  const open=async(query,section,title,click=false)=>{
    const {dialog,input,sections}=await openDocumentSearch(page);
    await input.fill(query);
    const result=sections.filter({hasText:title}).filter({hasText:'DataGrid'}).first();
    await expect(result).toBeVisible();
    if(click)await result.click();
    else await input.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(url=>url.hash==='#/components/data-grid?section=doc-components-data-grid-section-'+section);
    const heading=page.locator('#doc-components-data-grid-section-'+section);
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    return heading;
  };
  await open('셀 편집',6,'셀 편집과 값 바인딩',true);
  const virtual=await open('가상 스크롤',7,'가상 스크롤',true);
  await open('반응형 열 너비',9,'반응형 열 너비',true);
  await page.goBack();
  await expect(virtual).toBeFocused();
  await expect(virtual).toBeInViewport();
  await page.reload();
  await expect(virtual).toBeFocused();
  await expect(virtual).toBeInViewport();
  await open('셀 편집과 값 바인딩',6,'셀 편집과 값 바인딩');
});

test('section results appear once their index loads and IME composition does not navigate',async({page})=>{
  await page.goto('/index.html#/overview');
  await expect(page.getByRole('button',{name:'문서 검색',exact:true})).toBeVisible();
  let release;
  const ready=new Promise(resolve=>{release=resolve;});
  // Vite imports the index as JSON, while a production build loads a JS chunk.
  await page.route(/\/(?:[^/]+\.js|search-index\.json)(?:\?.*)?$/,async route=>{await ready;await route.continue();});
  const {dialog,input,sections}=await openDocumentSearch(page);
  try {
    await input.fill('selectedOptions');
    await input.press('Enter');
    await expect(dialog.getByRole('status')).toHaveText('섹션을 찾는 중입니다.');
  } finally { release(); }
  await expect(sections).toHaveCount(1);
  await input.dispatchEvent('keydown',{key:'Enter',isComposing:true});
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/#\/overview$/);
  await input.press('Enter');
  await expect(page.locator('#select-props-title')).toBeFocused();
});

test('Korean group names and synonyms find documents',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/overview');
  let {input,documents}=await openDocumentSearch(page);
  for(const [query,count] of [['폼',4],['토큰',5]]){
    await input.fill(query);
    await expect(documents).toHaveCount(count);
  }
  // Every pattern in the menu, in menu order. Layout sample pages are not listed.
  const patterns=routes.filter(({route,group})=>group?.startsWith('Patterns')&&!/^patterns\/(layout|page)\//.test(route));
  await input.fill('패턴');
  await expect(documents).toHaveText(patterns.map(({title})=>new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}`)));
  await input.fill('타이포그래피');
  await expect(documents).toHaveText([/^Typography/,/^Heading · Text · Caption/]);
  await input.fill('글꼴');
  await expect(documents).toHaveText([/^Typography/]);
  await input.press('Enter');
  await expect(page).toHaveURL(/#\/foundations\/typography$/);
  await expect(page.getByRole('heading',{level:1})).toBeFocused();
  ({input,documents}=await openDocumentSearch(page));
  await input.fill('다크');
  await documents.first().click();
  await expect(page).toHaveURL(/#\/foundations\/colors$/);
  // Selecting the open document focuses its title again.
  ({input,documents}=await openDocumentSearch(page));
  await input.fill('Colors');
  await input.press('Enter');
  await expect(page.getByRole('heading',{level:1})).toBeFocused();
  // The exact title comes before DateTimePicker, which also contains the words.
  ({input,documents}=await openDocumentSearch(page));
  await input.fill('Time picker');
  await expect(documents.first()).toHaveText(/^TimePicker/);
  await input.press('Enter');
  await expect(page).toHaveURL(/#\/components\/time-picker$/);
});

test('a business flow is listed once and opens its template document',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/overview');
  const {input,documents}=await openDocumentSearch(page);
  await input.fill('전자결재');
  await expect(documents.filter({hasText:/^전자결재/})).toHaveCount(1);
  await input.press('Enter');
  await expect(page).toHaveURL(/#\/templates\/approvals$/);
  await expect(page.getByRole('heading',{level:1,name:'전자결재',exact:true})).toBeFocused();
});

// #109: props, example headings and labels open the section that shows them.
test('props, section titles and example labels open the matching section',{tag:'@mobile'},async({page})=>{
  await page.goto('/index.html#/overview');
  const sectionHeading=name=>page.locator('.route-view h2').filter({hasText:name});
  const expectOpened=async(url,name)=>{
    await expect(page).toHaveURL(url);
    await expect(sectionHeading(name)).toBeFocused();
    await expect(sectionHeading(name)).toBeInViewport();
  };

  // No document mentions the prop, so Enter opens the closest section.
  let {dialog,input,options,documents,sections}=await openDocumentSearch(page);
  await input.fill('selectedOptions');
  await expect(sections).toHaveCount(1);
  await expect(documents).toHaveCount(0);
  await expect(sections.first()).toHaveAccessibleName('속성 · Select / SearchSelect / MultiSelect Select · selectedOptions');
  await input.press('Enter');
  await expectOpened(/#\/components\/select\?section=select-props$/,'속성 · Select / SearchSelect / MultiSelect');

  // The same prop in several components: the document name tells the results apart.
  ({input,sections}=await openDocumentSearch(page));
  await input.fill('variant');
  await expect(sections.filter({hasText:/Button · variant$/}).filter({hasText:/^Button API/})).toHaveCount(1);
  const textFields=sections.filter({hasText:/TextField · TextArea · variant$/});
  await expect(textFields).toHaveCount(1);
  await expect(textFields).toContainText('TextField / TextArea API');
  await textFields.click();
  await expectOpened(/#\/components\/text-fields\?section=text-fields-api$/,'TextField / TextArea API');

  // A section title leads props that only contain the word, such as fillHeight.
  ({input,sections}=await openDocumentSearch(page));
  await input.fill('Fill');
  await expect(sections.first()).toHaveAccessibleName('Outline과 Fill Icons');
  await sections.first().click();
  await expectOpened(/#\/foundations\/icons\?section=icon-fill-variants$/,'Outline과 Fill');

  // An example label reaches the bookmark examples, not icon lists.
  ({input,options,sections}=await openDocumentSearch(page));
  await input.fill('북마크');
  await expect(sections).toHaveCount(4);
  await expect(sections.nth(2)).toHaveAccessibleName('툴팁과 선택 상태 IconButton · 북마크');
  // Arrow keys move through the rows and wrap from the first to the last.
  await expect(options.first()).toHaveAttribute('aria-selected','true');
  await input.press('ArrowUp');
  await expect(sections.nth(3)).toHaveAttribute('aria-selected','true');
  await input.press('ArrowUp');
  await input.press('Enter');
  await expectOpened(/#\/components\/icon-button\?section=icon-button-states$/,'툴팁과 선택 상태');

  // Back returns to the previous section, and a shared address opens the same section again.
  await page.goBack();
  await expectOpened(/#\/foundations\/icons\?section=icon-fill-variants$/,'Outline과 Fill');
  await page.goto('/index.html#/components/select?section=select-props');
  await page.reload();
  await expectOpened(/#\/components\/select\?section=select-props$/,'속성 · Select / SearchSelect / MultiSelect');

  // Selecting the open section again keeps the address and focuses it.
  ({input,sections}=await openDocumentSearch(page));
  await input.fill('selectedOptions');
  await sections.first().click();
  await expectOpened(/#\/components\/select\?section=select-props$/,'속성 · Select / SearchSelect / MultiSelect');

  ({dialog,input,sections}=await openDocumentSearch(page));
  await input.fill('없는문서xyz');
  await expect(dialog.getByRole('status')).toContainText('검색 결과가 없습니다.');
  await expect(sections).toHaveCount(0);
  await input.press('Enter');
  await expect(dialog).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
});

const formerTitles=[
  ['비밀번호 변경','비밀번호 변경','patterns/form/project','form-password'],
  ['일정 예약','일정 예약','patterns/form/project','form-booking'],
  ['내 정보','내 정보','patterns/form/basic','form-profile'],
  ['Profile','내 정보','patterns/form/basic','form-profile'],
  ['선택과 환경 설정','선택과 환경 설정','patterns/form/basic','form-preferences'],
  ['읽기 전용과 비활성','읽기 전용과 비활성','patterns/form/basic','form-states'],
  ['상세 문의','상세 문의','patterns/files','form-inquiry'],
];

test('the former title of a joined document opens its example with Enter',async({page})=>{
  await page.goto('/index.html#/overview');
  // The index has loaded once this prop is listed, so every query below sees complete results.
  const first=await openDocumentSearch(page);
  await first.input.fill('selectedOptions');
  await expect(first.sections).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(first.dialog).toBeHidden();
  for(const [query,title,route,section] of formerTitles) {
    const {input,options,documents,sections}=await openDocumentSearch(page);
    await input.fill(query);
    await expect(options.first()).toHaveAttribute('aria-selected','true');
    await expect(options.first()).toContainText(title);
    // The index lists the same section, and it is shown once. The document is still offered.
    const document=require('./routes.json').find(item=>item.route===route).title;
    await expect(sections.getByText(title,{exact:true}),query).toHaveCount(1);
    await expect(documents.filter({hasText:document})).toHaveCount(1);
    await input.press('Enter');
    await expect(page).toHaveURL(url=>url.hash===`#/${route}?section=${section}`);
    await expect(page.locator(`#${section}-title`)).toBeFocused();
    await expect(page.locator(`#${section}-title`)).toBeInViewport();
  }
  // The opened example keeps its place through a reload, and going back returns to the previous one.
  await page.reload();
  await expect(page.locator('#form-inquiry-title')).toBeFocused();
  await page.goBack();
  await expect(page.locator('#form-states-title')).toBeFocused();
});

test('a former title opens its example while the section index is still loading',async({page})=>{
  // Visited first, so only the index is missing when the search opens.
  await page.goto('/index.html#/patterns/form/project');
  await expect(page.locator('#form-password')).toBeVisible();
  let release;
  const ready=new Promise(resolve=>{release=resolve;});
  await page.route(/\/(?:[^/]+\.js|search-index\.json)(?:\?.*)?$/,async route=>{await ready;await route.continue();});
  try {
    const {input,options}=await openDocumentSearch(page);
    await input.fill('비밀번호 변경');
    await expect(options.first()).toContainText('비밀번호 변경');
    await input.press('Enter');
    await expect(page).toHaveURL(/patterns\/form\/project\?section=form-password$/);
    await expect(page.locator('#form-password-title')).toBeFocused();
  } finally { release(); }
});
