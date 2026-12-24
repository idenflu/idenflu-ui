/** Opens the top bar search and returns its input and result rows. */
async function openDocumentSearch(page) {
  await page.getByRole('button', {name:'문서 검색', exact:true}).click();
  const dialog = page.getByRole('dialog', {name:'문서 검색', exact:true});
  const input = dialog.getByRole('combobox', {name:'문서 검색', exact:true});
  const group = name => dialog.getByRole('group', {name, exact:true}).getByRole('option');
  return {dialog, input, options:dialog.getByRole('option'), tokens:group('토큰'), documents:group('문서'), sections:group('섹션')};
}
module.exports = {openDocumentSearch};
