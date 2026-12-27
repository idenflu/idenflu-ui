/** An example that was a document of its own; its former names open its section. */
export type DocumentExample = {section:string; title:string; aliases?:readonly string[]};
export type SearchableDocument = {route:string; title:string; group:string; description:string; searchTerms:string; aliases?:readonly string[]; examples?:readonly DocumentExample[]};

/**
 * Korean names and common words for each navigation group. They apply to every
 * document in the group; document-specific synonyms stay in routes.json searchTerms.
 */
export const documentGroupSearchTerms:Readonly<Record<string,string>> = {
  'Getting started': '시작하기 개요 소개',
  Foundations: '기초 스타일 파운데이션',
  Components: '컴포넌트 구성 요소',
  Patterns: '패턴 화면 패턴',
};

export const normalizeDocumentSearch = (text:string) => text.toLocaleLowerCase().replace(/[\s_-]+/g, '');

/** A nested group, such as Components / 입력, also matches its parent's names. */
function groupText(group:string) {
  const parts = group.split(' / ');
  return parts.map((_, index) => {
    const name = parts.slice(0, index + 1).join(' / ');
    return `${parts[index]} ${documentGroupSearchTerms[name] ?? ''}`;
  }).join(' ');
}

const exampleNames = (example:DocumentExample) => [example.title, ...(example.aliases ?? [])];
const documentAliases = (item:SearchableDocument) =>
  [...(item.aliases ?? []), ...(item.examples?.flatMap(exampleNames) ?? [])];
const documentText = (item:SearchableDocument) =>
  normalizeDocumentSearch(`${item.title} ${item.description} ${item.searchTerms} ${item.route} ${groupText(item.group)} ${documentAliases(item).join(' ')}`);

/** The separate words of a query. A CSS variable name stays one word. */
const queryWords = (query:string) => query.trim().split(/\s+/).map(normalizeDocumentSearch).filter(Boolean);

/**
 * Documents whose title, description, synonyms, route or group names contain the query.
 * When none holds the whole query, documents that contain every word of it in different
 * places are listed, such as 버튼 로딩.
 */
export function searchDocuments<T extends SearchableDocument>(documents:readonly T[], query:string):T[] {
  // Keep the ordinary document matches beside the exact CSS variable result.
  const plain = query.trim().replace(/^--ids-(?=[a-z0-9])/i, '');
  const needle = normalizeDocumentSearch(plain);
  if (!needle) return [...documents];
  const together = documents.filter(item => documentText(item).includes(needle));
  const words = queryWords(plain);
  if (together.length || words.length < 2) return together;
  return documents.filter(item => {
    const text = documentText(item);
    return words.every(word => text.includes(word));
  });
}

/** The title, and each component of a joined title such as Table · Pagination. */
const titleNames = (title:string) => [title, ...title.split(' · ')];

/** Enter opens an exact title match before earlier partial matches, such as TimePicker over DateTimePicker. */
export function documentSearchTarget<T extends SearchableDocument>(shown:readonly T[], query:string):T | undefined {
  const needle = normalizeDocumentSearch(query.trim());
  return shown.find(item => titleNames(item.title).some(name => normalizeDocumentSearch(name) === needle))
    ?? shown.find(item => documentAliases(item).some(alias => normalizeDocumentSearch(alias) === needle))
    ?? shown[0];
}

/**
 * The example section whose title or former name is exactly the query. It is read from
 * routes.json, so it is found before the section index loads. A document of the same title comes
 * first instead, as 전자결재 names both a pattern and a template.
 */
export function documentExampleTarget<T extends SearchableDocument>(documents:readonly T[], query:string):{document:T; example:DocumentExample} | undefined {
  const needle = normalizeDocumentSearch(query.trim());
  if (!needle || documents.some(item => titleNames(item.title).some(name => normalizeDocumentSearch(name) === needle))) return undefined;
  for (const document of documents) {
    const example = document.examples?.find(item => exampleNames(item).some(name => normalizeDocumentSearch(name) === needle));
    if (example) return {document, example};
  }
  return undefined;
}

/** The CSS custom property a query names, such as --ids-primary-pressed, or null for keywords. */
export function cssVariableQuery(query:string) {
  const name = query.trim().toLocaleLowerCase();
  return /^--[\w-]+$/.test(name) ? name : null;
}

/**
 * The token whose CSS variable name is exactly the query. Keywords and partial names find
 * documents only, so tokens are never registered one by one as document synonyms.
 */
export function tokenSearchTarget<T>(tokens:ReadonlyMap<string, T>, query:string):T | undefined {
  const name = cssVariableQuery(query);
  return name ? tokens.get(name) : undefined;
}

/** A document section from the generated search index (site/scripts/search-index.mjs). */
export type SearchableSection = {
  route:string; section:string; title:string;
  /** Item names in the section's reference tables, such as props, events and keys. */
  names:readonly string[];
  /** Example headings and labels rendered in the section. */
  keywords:readonly string[];
};
export type SectionMatchField = 'title' | 'name' | 'keyword';
export type SectionResult<T extends SearchableSection> = {item:T; field:SectionMatchField; match:string};

/** Shorter queries, such as a single Korean syllable, list documents only. */
export const minimumSectionQuery = 2;
const fieldRank:Record<SectionMatchField, number> = {title:0, name:1, keyword:2};
const wordsOf = (text:string) => text.split(/[\s·/(),:]+/).map(normalizeDocumentSearch).filter(Boolean);

/** 0 equal, 1 a whole word, 2 a word or text start, 3 inside the text, or -1. */
function matchQuality(text:string, needle:string) {
  const whole = normalizeDocumentSearch(text);
  if (whole === needle) return 0;
  const words = wordsOf(text);
  if (words.includes(needle)) return 1;
  if (whole.startsWith(needle) || words.some(word => word.startsWith(needle))) return 2;
  return whole.includes(needle) ? 3 : -1;
}

/** A section holding at least one word of the query, with every other word in it or its document. */
function wordsMatch<T extends SearchableSection>(item:T, words:readonly string[], documentTitle:string) {
  const fields:[SectionMatchField, string][] = [
    ['title', item.title],
    ...item.names.map((name):[SectionMatchField, string] => ['name', name]),
    ...item.keywords.map((keyword):[SectionMatchField, string] => ['keyword', keyword]),
  ];
  const owner = normalizeDocumentSearch(documentTitle);
  const found:{field:SectionMatchField; match:string}[] = [];
  for (const word of words) {
    const match = fields.find(([, text]) => normalizeDocumentSearch(text).includes(word));
    if (match) found.push({field:match[0], match:match[1]});
    else if (!owner.includes(word)) return undefined;
  }
  const first = found[0];
  // Past every score of a text that holds the whole query.
  return first && {result:{item, field:first.field, match:first.match}, score:100 - found.length};
}

/**
 * Sections whose title, table item names or example keywords contain the query, best
 * first: how closely the text matches comes before which field matched, and the title
 * before names before keywords. A word found only inside an example keyword is listed
 * last, so names such as selectedOptions or a section title such as Outline과 Fill lead.
 * Ties keep the navigation order of the index. Sections that hold the words of a query only
 * apart, or with the rest in the title of their document, follow all of these.
 */
export function searchSections<T extends SearchableSection>(sections:readonly T[], query:string, documentTitle:(route:string) => string = () => ''):SectionResult<T>[] {
  const needle = normalizeDocumentSearch(query.trim());
  if (needle.length < minimumSectionQuery) return [];
  const words = queryWords(query);
  const ranked:{result:SectionResult<T>; score:number; index:number}[] = [];
  sections.forEach((item, index) => {
    let best:{result:SectionResult<T>; score:number} | undefined;
    const consider = (field:SectionMatchField, text:string) => {
      const quality = matchQuality(text, needle);
      if (quality < 0) return;
      const score = quality * 3 + fieldRank[field];
      if (!best || score < best.score) best = {result:{item, field, match:text}, score};
    };
    consider('title', item.title);
    for (const name of item.names) consider('name', name);
    for (const keyword of item.keywords) consider('keyword', keyword);
    if (!best && words.length > 1) best = wordsMatch(item, words, documentTitle(item.route));
    if (best) ranked.push({...best, index});
  });
  return ranked.sort((a, b) => a.score - b.score || a.index - b.index).map(entry => entry.result);
}
