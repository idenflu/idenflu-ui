import * as React from "react";
import tokenFile from "@idenflu/idf-ui-react/tokens.json";
import { tokenKey, tokenSectionId } from "../../design-tokens/model";
import { packageVersionLabel } from "../../published-version";

export type Theme = "light" | "dark";
type ThemeValue = { value: unknown; css: string };
type TokenEntry = { type: string | null; light: ThemeValue; dark: ThemeValue };

const isTokenEntry = (value: unknown): value is TokenEntry =>
  Boolean(value) && typeof value === "object" && "light" in (value as object) && "dark" in (value as object);

// Every theme-level token of this docs build's tokens.json, whatever category holds it.
// Scoped variants and metadata such as themes and units are skipped.
const tokenEntries = new Map<string, TokenEntry>();
for (const group of Object.values(tokenFile as unknown as Record<string, unknown>)) {
  if (!group || typeof group !== "object" || Array.isArray(group)) continue;
  for (const [name, entry] of Object.entries(group as Record<string, unknown>)) {
    if (name.startsWith("--") && isTokenEntry(entry)) tokenEntries.set(name, entry);
  }
}

/** Token names of tokens.json that match the pattern, in file order. */
export const tokenNames = (pattern: RegExp) => [...tokenEntries.keys()].filter((name) => pattern.test(name));

/** The numeric default of a token, such as 24 for --ids-space-06. */
export function tokenNumber(name: string, theme: Theme = "light"): number | undefined {
  const value = tokenEntries.get(name)?.[theme].value;
  return typeof value === "number" ? value : undefined;
}

/** The CSS text a token declares, such as "calc(var(--ids-space-unit) * 6)". */
export const tokenCss = (name: string, theme: Theme = "light") => tokenEntries.get(name)?.[theme].css;

/** A package default for tables: px for lengths, ms for durations, CSS text for shadows. */
export function formatDefault(name: string, theme: Theme = "light"): string {
  const entry = tokenEntries.get(name);
  if (!entry) return "—";
  const { value, css } = entry[theme];
  if (typeof value === "number") return entry.type === "dimension" ? `${value}px` : entry.type === "duration" ? `${value}ms` : String(value);
  return typeof value === "string" ? value : css;
}

const luminance = (color: string) => {
  const match = /^#([\da-f]{6})$/i.exec(color);
  if (!match) return undefined;
  const [r, g, b] = (match[1].match(/../g) ?? []).map((pair) => {
    const channel = parseInt(pair, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG contrast of two opaque #RRGGBB colors, rounded down so 4.499 never reads as 4.5. */
export function contrastText(foreground: string, background: string) {
  const first = luminance(foreground), second = luminance(background);
  if (first === undefined || second === undefined) return "—";
  const ratio = (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
  return `${(Math.floor(ratio * 100) / 100).toFixed(2)}:1`;
}

/** The token's entry on the Design Tokens page. Only tokens published in tokens.json have one. */
export const tokenHref = (name: string) =>
  tokenEntries.has(name) ? `#/foundations/tokens?section=${tokenSectionId("web-react", tokenKey(name))}` : undefined;

export function TokenName({ name }: { name: string }) {
  const href = tokenHref(name);
  return href ? (
    <a className="foundation-token-link" href={href}>
      <code>{name}</code>
    </a>
  ) : (
    <code className="foundation-token-name">{name}</code>
  );
}

export const currentTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

/** Computed values read through a hidden probe that inherits the root's custom properties. */
function withProbe<T>(read: (probe: HTMLElement) => T): T {
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;forced-color-adjust:none";
  document.body.append(probe);
  try {
    return read(probe);
  } finally {
    probe.remove();
  }
}

/** Current px values of length tokens, after the docs preferences. */
export function readLengths(names: readonly string[]): Record<string, number> {
  return withProbe((probe) =>
    Object.fromEntries(
      names.map((name) => {
        probe.style.paddingInlineStart = `var(${name}, 0px)`;
        return [name, Math.round(parseFloat(getComputedStyle(probe).paddingInlineStart) * 100) / 100 || 0];
      }),
    ),
  );
}

const hex = (channels: number[]) =>
  `#${channels.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("").toUpperCase()}`;

/** Current colors as #RRGGBB, including color-mix() roles that compute to color(srgb …). */
export function readColors(names: readonly string[]): Record<string, string> {
  return withProbe((probe) =>
    Object.fromEntries(
      names.map((name) => {
        probe.style.color = `var(${name})`;
        const color = getComputedStyle(probe).color;
        const srgb = color.match(/^color\(srgb ([\d.e+-]+) ([\d.e+-]+) ([\d.e+-]+)/);
        const channels = srgb ? srgb.slice(1, 4).map((value) => Number(value) * 255) : (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
        return [name, channels.length === 3 ? hex(channels) : color];
      }),
    ),
  );
}

/** Current root text of tokens that need no calculation, such as durations and shadows. */
export function readTexts(names: readonly string[]): Record<string, string> {
  const styles = getComputedStyle(document.documentElement);
  return Object.fromEntries(names.map((name) => [name, styles.getPropertyValue(name).trim().replace(/\s+/g, " ")]));
}

/**
 * Reads again when the theme or the docs preferences change the root, so only current values
 * and live examples move while the package defaults stay fixed.
 */
export function useRootSnapshot<T>(read: () => T): T {
  const reader = React.useRef(read);
  reader.current = read;
  const [value, setValue] = React.useState(read);
  React.useEffect(() => {
    const update = () => setValue(reader.current());
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-motion", "style"] });
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    media?.addEventListener("change", update);
    document.addEventListener("preferenceschange", update);
    update();
    return () => {
      media?.removeEventListener("change", update);
      observer.disconnect();
      document.removeEventListener("preferenceschange", update);
    };
  }, []);
  return value;
}

/** Where the numbers come from: this docs build's sources, apart from the published package. */
export function ValueSource() {
  return (
    <dl className="foundation-source" aria-label="값의 출처">
      <div>
        <dt>패키지 기본값</dt>
        <dd>
          이 문서를 빌드한 소스의 <code>@idenflu/idf-ui-react/tokens.json</code>과 패키지 CSS입니다.
        </dd>
      </div>
      <div>
        <dt>게시 버전</dt>
        <dd>
          {packageVersionLabel}. 문서 빌드 소스가 게시 버전보다 새로우면 기본값이 설치한 패키지와 다를 수 있습니다.
        </dd>
      </div>
      <div>
        <dt>현재 값</dt>
        <dd>화면 조정과 테마를 반영해 이 화면에서 계산한 값입니다.</dd>
      </div>
    </dl>
  );
}

/** The implementations a topic documents. React is the only published one, so it is the only code shown. */
export function PlatformNote({ platform }: { platform: "Web" | "React" }) {
  return (
    <p className="foundation-platform">
      <span className="foundation-platform-name">{platform}</span>
      {platform === "Web"
        ? "CSS 변수로 표현합니다. styles.css를 불러온 모든 화면에서 같은 이름을 읽습니다."
        : "@idenflu/idf-ui-react 컴포넌트와 공개 CSS 변수로 적용합니다. 현재 제공하는 구현은 React입니다."}
    </p>
  );
}

export function RelatedLinks({ items }: { items: readonly { href: string; title: string; text: string }[] }) {
  return (
    <ul className="site-install-next">
      {items.map((item) => (
        <li key={item.href}>
          <a href={item.href}>{item.title}</a>
          <span>{item.text}</span>
        </li>
      ))}
    </ul>
  );
}
