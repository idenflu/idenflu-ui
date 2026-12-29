import { normalizeDocumentSearch, type SearchableDocument } from "./document-search";

/** The top-level menu of a category, such as Components in Components / 입력. */
export const menuGroup = (group: string) => group.split(" / ")[0];
const menuCategory = (group: string) => group.split(" / ")[1] ?? "";

/** Korean names of the top-level menus. Common words such as 화면 would match whole menus. */
const groupNames: Readonly<Record<string, readonly string[]>> = {
  "Getting started": ["시작하기"],
  Foundations: ["기초", "파운데이션"],
  Components: ["컴포넌트"],
  Patterns: ["패턴"],
  Templates: ["템플릿"],
};

/** Start and end offsets of the matched part, for highlighting. */
export type TextRange = readonly [number, number];
export type MenuMatch<T> = {
  item: T;
  title?: TextRange;
  /** Set when the name of the top-level menu matched. */
  group?: TextRange;
  /** Why a document is listed although its title does not contain the query. */
  reason?: { kind: "관련어" | "분류"; text: string };
};

const normalize = (text: string) => normalizeDocumentSearch(text.normalize("NFC")).replace(/·/g, "");
/** An empty query, or one with only spaces and separators, leaves the menu as it is. */
export const hasMenuFilter = (query: string) => normalize(query) !== "";

const initials = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
const vowels = "ㅏ ㅐ ㅑ ㅒ ㅓ ㅔ ㅕ ㅖ ㅗ ㅗㅏ ㅗㅐ ㅗㅣ ㅛ ㅜ ㅜㅓ ㅜㅔ ㅜㅣ ㅠ ㅡ ㅡㅣ ㅣ".split(" ");
const finals = " ㄱ ㄲ ㄱㅅ ㄴ ㄴㅈ ㄴㅎ ㄷ ㄹ ㄹㄱ ㄹㅁ ㄹㅂ ㄹㅅ ㄹㅌ ㄹㅍ ㄹㅎ ㅁ ㅂ ㅂㅅ ㅅ ㅆ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ".split(" ");
/**
 * The letters of a syllable in typing order. A word still being typed holds the next consonant
 * under its last syllable, such as 벝 on the way to 버튼, and only its letters match. Comparing
 * letters needs no composition events, which mobile keyboards do not all send.
 */
function letters(char: string) {
  const code = char.charCodeAt(0) - 0xac00;
  return code < 0 || code >= 11172
    ? char
    : initials[Math.floor(code / 588)] + vowels[Math.floor((code % 588) / 28)] + finals[code % 28];
}
type Pass = "normal" | "prefix" | "letters";
const prepare = (query: string, pass: Pass) => pass === "letters" ? [...query].map(letters).join("") : query;

/** How many characters from `at` the query covers, or 0 when they differ. */
function covered(text: string, at: number, needle: string, pass: Pass) {
  if (pass !== "letters") return text.startsWith(needle, at) ? needle.length : 0;
  let read = "";
  for (let index = at; index < text.length; index += 1) {
    read += letters(text[index]);
    if (read.length >= needle.length) return read.startsWith(needle) ? index - at + 1 : 0;
    if (!needle.startsWith(read)) return 0;
  }
  return 0;
}

/** The query inside a displayed name, ignoring its spaces and separators. */
function findRange(name: string, query: string, pass: Pass, startOnly = false): TextRange | undefined {
  let text = "";
  const offsets: number[] = [];
  for (let index = 0; index < name.length; index += 1) {
    const char = normalize(name[index]);
    if (!char) continue;
    text += char;
    offsets.push(index);
  }
  for (let at = 0; at < (startOnly ? 1 : text.length); at += 1) {
    const length = covered(text, at, query, pass);
    if (length) return [offsets[at], offsets[at + length - 1] + 1];
  }
  return undefined;
}

type Term = { text: string; key: string };
// The documents stay the same while the reader types, so their terms are normalized once.
const documentTerms = new WeakMap<SearchableDocument, readonly (readonly Term[])[]>();
function termsOf(item: SearchableDocument) {
  let lists = documentTerms.get(item);
  if (!lists) {
    lists = [item.aliases ?? [], item.searchTerms.split(/\s+/)].map((terms) =>
      terms.map((text) => ({ text, key: normalize(text) })).filter((term) => term.key)
    );
    documentTerms.set(item, lists);
  }
  return lists;
}

/** The related term that starts with the query. Adjacent words also match together, such as 작업 순서. */
function findTerm(terms: readonly Term[], query: string, pass: Pass) {
  for (let start = 0; start < terms.length; start += 1) {
    const first = terms[start].key[0];
    if ((pass === "letters" ? letters(first)[0] : first) !== query[0]) continue;
    const length = covered(terms.slice(start, start + 4).map((term) => term.key).join(""), 0, query, pass);
    if (!length) continue;
    let end = start, read = 0;
    while (read < length) read += terms[end++].key.length;
    if (pass === "normal" && query.length === 1 && read !== length) continue;
    return terms.slice(start, end).map((term) => term.text).join(" ");
  }
  return undefined;
}

function matchDocument<T extends SearchableDocument>(item: T, query: string, pass: Pass): MenuMatch<T> | undefined {
  const title = findRange(item.title, query, pass);
  if (title) return { item, title };
  const [aliases, related] = termsOf(item);
  const term = findTerm(aliases, query, pass) ?? findTerm(related, query, pass);
  if (term) return { item, reason: { kind: "관련어", text: term } };
  const category = menuCategory(item.group);
  if (findRange(category, query, pass)) return { item, reason: { kind: "분류", text: category } };
  if (query.length < 2) return undefined;
  const top = menuGroup(item.group);
  const group = findRange(top, query, pass, true);
  return group || groupNames[top]?.some((name) => findRange(name, query, pass, true)) ? { item, group } : undefined;
}

/**
 * Documents whose menu name, related terms or category match, in menu order. Descriptions and
 * page contents are left to the document search. When nothing holds the whole query, documents
 * matching every word of it are listed.
 */
export function filterMenu<T extends SearchableDocument>(documents: readonly T[], value: string): MenuMatch<T>[] {
  const query = normalize(value);
  if (!query) return [];
  const words = [...new Set(value.trim().split(/\s+/).map(normalize).filter(Boolean))];
  // Prefer 표 over 표시. Only try partial Korean syllables if whole syllables found nothing.
  const passes: Pass[] = ["normal"];
  if (words.some((word) => word.length === 1)) passes.push("prefix");
  if (/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(query)) passes.push("letters");
  for (const pass of passes) {
    const needle = prepare(query, pass);
    const whole = documents.flatMap((item) => matchDocument(item, needle, pass) ?? []);
    if (whole.length) return whole;
    if (words.length < 2) continue;
    const needles = words.map((word) => prepare(word, pass));
    const separate = documents.flatMap((item): MenuMatch<T>[] => {
      const hits: MenuMatch<T>[] = [];
      for (const word of needles) {
        const hit = matchDocument(item, word, pass);
        if (!hit) return [];
        hits.push(hit);
      }
      return [{
        item,
        title: hits.find((hit) => hit.title)?.title,
        group: hits.find((hit) => hit.group)?.group,
        reason: hits.find((hit) => hit.reason)?.reason,
      }];
    });
    if (separate.length) return separate;
  }
  return [];
}
