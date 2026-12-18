export type SearchableDocument = {route:string; title:string; group:string; description:string; searchTerms:string};

/**
 * Korean names and common words for each navigation group. They apply to every
 * document in the group; document-specific synonyms stay in routes.json searchTerms.
 */
export const documentGroupSearchTerms:Readonly<Record<string,string>> = {
  'Getting started': '시작하기 개요 소개',
  Foundations: '기초 스타일 파운데이션',
  Components: '컴포넌트 구성 요소',
  Patterns: '패턴 화면 패턴',
  'Patterns / Form': '폼 양식 입력 양식 form',
};

export const normalizeDocumentSearch = (text:string) => text.toLocaleLowerCase().replace(/[\s_-]+/g, '');

/** A nested group, such as Patterns / Form, also matches its parent's names. */
function groupText(group:string) {
  const parts = group.split(' / ');
  return parts.map((_, index) => {
    const name = parts.slice(0, index + 1).join(' / ');
    return `${parts[index]} ${documentGroupSearchTerms[name] ?? ''}`;
  }).join(' ');
}

const documentText = (item:SearchableDocument) =>
  normalizeDocumentSearch(`${item.title} ${item.description} ${item.searchTerms} ${item.route} ${groupText(item.group)}`);

/** Documents whose title, description, synonyms, route or group names contain the query. */
export function searchDocuments<T extends SearchableDocument>(documents:readonly T[], query:string):T[] {
  const needle = normalizeDocumentSearch(query.trim());
  return needle ? documents.filter(item => documentText(item).includes(needle)) : [...documents];
}

/** Enter opens an exact title match before earlier partial matches, such as Time picker over Datetime picker. */
export function documentSearchTarget<T extends SearchableDocument>(shown:readonly T[], query:string):T | undefined {
  const needle = normalizeDocumentSearch(query.trim());
  return shown.find(item => normalizeDocumentSearch(item.title) === needle) ?? shown[0];
}
