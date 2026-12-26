import { parseThemeSettings, themeJsonFile, type ThemeSettings } from "./settings";

/**
 * Themes a reader saved under a name, kept in this browser. Only an explicit save, overwrite or
 * delete writes here; the theme being edited stays in the tab (store.ts). Each entry holds the
 * exported settings JSON and is checked like an import. Entries that cannot be read are counted,
 * kept as they are and never dropped by another save.
 */
export const libraryKey = "idenflu-ui-saved-themes";
export const maxSavedThemes = 50;
export const maxThemeTitle = 40;
const schemaVersion = 1;

export type SavedTheme = Readonly<{ title: string; savedAt: string; settings: ThemeSettings }>;
export type ThemeLibrary =
  /** The browser refuses storage, such as in a restricted context. */
  | { status: "blocked" }
  /** The stored text is not a list this editor knows. It is kept until the reader clears it. */
  | { status: "damaged"; raw: string }
  | { status: "ready"; themes: readonly SavedTheme[]; unreadable: readonly unknown[] };

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;
/** Reading window.localStorage itself throws when storage is blocked. */
export type StorageAccess = () => StorageLike;
const browserStorage: StorageAccess = () => window.localStorage;

/** Outer and repeated spaces do not make another name, and neither do letter case or the typed form of 한글. */
export const cleanTitle = (text: string) => text.normalize("NFC").replace(/\s+/g, " ").trim();
const titleKey = (text: string) => cleanTitle(text).toLocaleLowerCase("ko");
export const sameTitle = (a: string, b: string) => titleKey(a) === titleKey(b);

export function titleError(text: string): string | undefined {
  const title = cleanTitle(text);
  if (!title) return "저장할 이름을 입력해주세요.";
  if (title.length > maxThemeTitle) return `이름은 ${maxThemeTitle}자까지 쓸 수 있습니다.`;
  return undefined;
}

export const sameSettings = (a: ThemeSettings, b: ThemeSettings) => themeJsonFile(a) === themeJsonFile(b);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function readEntry(value: unknown): SavedTheme | null {
  if (!isRecord(value) || typeof value.title !== "string" || titleError(value.title)) return null;
  if (typeof value.savedAt !== "string" || Number.isNaN(Date.parse(value.savedAt)) || !isRecord(value.settings)) return null;
  const parsed = parseThemeSettings(JSON.stringify(value.settings));
  return "settings" in parsed ? { title: cleanTitle(value.title), savedAt: value.savedAt, settings: parsed.settings } : null;
}

export function parseLibrary(raw: string | null): Exclude<ThemeLibrary, { status: "blocked" }> {
  if (raw === null) return { status: "ready", themes: [], unreadable: [] };
  let file: unknown;
  try {
    file = JSON.parse(raw);
  } catch {
    return { status: "damaged", raw };
  }
  if (!isRecord(file) || file.schemaVersion !== schemaVersion || !Array.isArray(file.themes)) return { status: "damaged", raw };
  const themes: SavedTheme[] = [], unreadable: unknown[] = [];
  for (const value of file.themes) {
    const entry = readEntry(value);
    // The first entry keeps a name that appears twice.
    if (entry && !themes.some((theme) => sameTitle(theme.title, entry.title))) themes.push(entry);
    else unreadable.push(value);
  }
  return { status: "ready", themes, unreadable };
}

export function readLibrary(access: StorageAccess = browserStorage): ThemeLibrary {
  try {
    return parseLibrary(access().getItem(libraryKey));
  } catch {
    return { status: "blocked" };
  }
}

/** Why nothing was written. exists carries the saved theme, so the reader can compare before replacing it. */
export type LibraryFailure =
  | { ok: false; reason: "blocked" | "damaged" | "full" | "limit" | "missing" }
  | { ok: false; reason: "invalid"; message: string }
  | { ok: false; reason: "exists"; theme: SavedTheme };
export type LibraryResult = { ok: true; library: ThemeLibrary } | LibraryFailure;

function write(themes: readonly SavedTheme[], unreadable: readonly unknown[], access: StorageAccess): LibraryResult {
  const entries = themes.map(({ settings, ...theme }) => ({ ...theme, settings: JSON.parse(themeJsonFile(settings)) as unknown }));
  const raw = JSON.stringify({ schemaVersion, themes: [...entries, ...unreadable] });
  try {
    access().setItem(libraryKey, raw);
  } catch (error) {
    // Browsers name a full store differently, and a blocked one throws a SecurityError.
    const name = error instanceof Error ? error.name : "";
    return { ok: false, reason: /quota/i.test(name) ? "full" : "blocked" };
  }
  return { ok: true, library: parseLibrary(raw) };
}

/** Every change starts from what is stored now, so themes another tab saved meanwhile are kept. */
function change(access: StorageAccess, edit: (library: Extract<ThemeLibrary, { status: "ready" }>) => LibraryResult): LibraryResult {
  const library = readLibrary(access);
  return library.status === "ready" ? edit(library) : { ok: false, reason: library.status };
}

/**
 * Saves the settings under a name. A name in use is refused with the saved theme unless replace
 * names the version the reader agreed to replace, so a newer save from another tab is asked again.
 */
export function saveTheme(
  text: string,
  settings: ThemeSettings,
  { replace, now = new Date(), access = browserStorage }: { replace?: string; now?: Date; access?: StorageAccess } = {},
): LibraryResult {
  const message = titleError(text);
  if (message) return { ok: false, reason: "invalid", message };
  return change(access, ({ themes, unreadable }) => {
    const theme = { title: cleanTitle(text), savedAt: now.toISOString(), settings };
    const used = themes.find((item) => sameTitle(item.title, theme.title));
    if (used && replace !== used.savedAt) return { ok: false, reason: "exists", theme: used };
    if (!used && themes.length >= maxSavedThemes) return { ok: false, reason: "limit" };
    return write([theme, ...themes.filter((item) => item !== used)], unreadable, access);
  });
}

export const deleteTheme = (title: string, access: StorageAccess = browserStorage): LibraryResult =>
  change(access, ({ themes, unreadable }) => {
    const left = themes.filter((theme) => !sameTitle(theme.title, title));
    return left.length === themes.length ? { ok: false, reason: "missing" } : write(left, unreadable, access);
  });

/** Removes only the entries that cannot be read. */
export const dropUnreadable = (access: StorageAccess = browserStorage): LibraryResult =>
  change(access, ({ themes }) => write(themes, [], access));

/** Clears text this editor cannot read, after the reader chose to. */
export function clearLibrary(access: StorageAccess = browserStorage): LibraryResult {
  try {
    access().removeItem(libraryKey);
    return { ok: true, library: parseLibrary(null) };
  } catch {
    return { ok: false, reason: "blocked" };
  }
}

/** The original text or entries, for a backup before they are removed. */
export const backupText = (library: ThemeLibrary) =>
  library.status === "damaged" ? library.raw : library.status === "ready" ? JSON.stringify(library.unreadable, null, 2) : "";

export const failureText = (failure: LibraryFailure): string => {
  switch (failure.reason) {
    case "invalid": return failure.message;
    case "exists": return `‘${failure.theme.title}’ 이름으로 저장한 테마가 있습니다. 바꾸려면 덮어쓰기를 누르고, 남겨두려면 다른 이름을 입력해주세요.`;
    case "full": return "브라우저 저장 공간이 부족해 저장하지 못했습니다. 쓰지 않는 테마를 지우거나 설정 JSON으로 내려받아 주세요.";
    case "limit": return `테마는 ${maxSavedThemes}개까지 저장할 수 있습니다. 쓰지 않는 테마를 지운 뒤 다시 저장해주세요.`;
    case "missing": return "이미 지워진 테마입니다. 목록을 새로 표시했습니다.";
    case "damaged": return "저장된 테마 목록을 읽을 수 없어 바꾸지 않았습니다. 테마 열기에서 원본을 내려받고 비울 수 있습니다.";
    case "blocked": return "이 브라우저에서 저장소를 쓸 수 없어 저장하지 못했습니다. 설정 JSON으로 내려받아 보관해주세요.";
  }
};
