import * as React from "react";
import { documentHref } from "../../../document-routes";
import { designTokenDocument, designTokensByName } from "../../../design-tokens/catalog";
import { sameAsDefault, variantMeasureId, type Measurement } from "../../../design-tokens/measure";
import { formatTokenValue, type ThemeName, type ThemedValue, type TokenCatalogEntry } from "../../../design-tokens/model";

/* Pieces the token list, a token's detail and the component views share. */
export const tokensRoute = "foundations/tokens";
export const units = designTokenDocument.units;
export const themeLabels: Record<ThemeName, string> = { light: "라이트", dark: "다크" };
export type Values = ReadonlyMap<string, Measurement>;
/** Opens a token or a component view from another one and keeps the way back to the list. */
export type OpenSection = (event: React.MouseEvent, id: string) => void;

export const isStandardClick = (event: React.MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export function DefaultText({ value, entry }: { value: ThemedValue; entry: TokenCatalogEntry }) {
  const text = formatTokenValue(value.value, entry.type, units);
  if (text !== null) return <code className="design-tokens-value">{text}</code>;
  // An expression the generator cannot compute keeps its CSS and the reason, never a guess.
  return (
    <span className="design-tokens-reason">
      계산할 수 없음 · {value.reason ?? "이유가 기록되지 않았습니다."} · <code>{value.css}</code>
    </span>
  );
}

export function ChangedMark({ entry, value, measurement }: { entry: TokenCatalogEntry; value: ThemedValue; measurement?: Measurement }) {
  const same = sameAsDefault(entry.type, value.value, measurement?.text ?? null);
  return same === false ? <span className="design-tokens-changed">기본값과 다름</span> : null;
}

/** The value the browser computes now, in the current theme and settings. */
export function CurrentText({ entry, values, theme }: { entry: TokenCatalogEntry; values: Values; theme: ThemeName }) {
  if (entry.sized) {
    return (
      <code className="design-tokens-value">
        {entry.sized.variants
          .map(variant => `${variant.size} ${values.get(variantMeasureId(entry.id, variant.size))?.text ?? "계산할 수 없음"}`)
          .join(" · ")}
      </code>
    );
  }
  const measurement = values.get(entry.id);
  if (!measurement) return <span className="design-tokens-reason">측정 중</span>;
  if (measurement.text === null) return <span className="design-tokens-reason">계산할 수 없음</span>;
  return (
    <>
      <code className="design-tokens-value">{measurement.text}</code>
      {entry.root && <ChangedMark entry={entry} value={entry.root[theme]} measurement={measurement} />}
    </>
  );
}

export function TokenPreview({ entry }: { entry: TokenCatalogEntry }) {
  const variable = `var(${entry.name})`;
  const { role, topic } = entry.description;
  let preview: React.ReactNode = null;
  if (entry.support !== "supported") preview = null;
  else if (entry.type === "color") preview = <span className="design-tokens-swatch" style={{ background: variable }} />;
  else if (entry.type === "shadow") preview = <span className="design-tokens-shadow" style={{ boxShadow: variable }} />;
  else if (role === "font-family") preview = <span className="design-tokens-sample" style={{ fontFamily: variable }}>Aa가</span>;
  else if (role === "font-weight") preview = <span className="design-tokens-sample" style={{ fontWeight: variable }}>가</span>;
  else if (role === "font-size") preview = <span className="design-tokens-sample" style={{ fontSize: variable }}>가</span>;
  else if (entry.sized) {
    // A size has no variable of its own, so the bar computes the same expression at medium.
    const medium = entry.sized.variants.find(variant => variant.size === "md");
    preview = <span className="design-tokens-bar" style={{ inlineSize: medium?.light.css }} />;
  } else if (entry.type === "dimension" && topic !== "typography") preview = <span className="design-tokens-bar" style={{ inlineSize: variable }} />;
  else if (entry.type === "duration" || entry.type === "easing") preview = <span className="design-tokens-glyph">ms</span>;
  else if (topic === "layer") preview = <span className="design-tokens-glyph">z</span>;
  return <span className="design-tokens-preview" aria-hidden="true">{preview}</span>;
}

export function TokenName({ name, current, onOpen }: { name: string; current: string; onOpen: OpenSection }) {
  const target = designTokensByName.get(name);
  if (name === current || !target) return <code>{name}</code>;
  return (
    <a href={documentHref(tokensRoute, target.id)} onClick={event => onOpen(event, target.id)}>
      <code>{name}</code>
    </a>
  );
}
