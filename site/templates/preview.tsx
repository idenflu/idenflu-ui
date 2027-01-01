import * as React from "react";
import { Segmented, Switch } from "@idenflu/idf-ui-react";
import { ExpandableExample } from "../components/ExpandableExample";
import { surfaceNames, type SurfaceStyle } from "../surface";
import { useThemeEditor } from "../theme-editor/store";
import { themeAddressText, type ThemeMode } from "../theme-editor/settings";
import type { Template } from "./catalog";
import type { TemplateTheme } from "./choice";
import { onUpdate, sendUpdate } from "./frame";
import { templateAddress, themeSurface } from "./theme";

/** 1280px is a desktop screen scaled down to the room there is, so two of them can still be compared. */
const desktop = 1280;
const widths = [
  { value: "full", label: "맞춤" },
  { value: "desktop", label: `${desktop}px` },
  { value: "tablet", label: "768px" },
  { value: "mobile", label: "320px" },
];
const themeNames: Readonly<Record<TemplateTheme, string>> = { default: "기본 테마", edited: "편집한 테마" };
export const themeOptions = Object.entries(themeNames).map(([value, label]) => ({ value, label }));
const surfaceOptions = Object.entries(surfaceNames).map(([value, label]) => ({ value, label }));
const modeOptions = [{ value: "light", label: "라이트" }, { value: "dark", label: "다크" }];

function subscribeMode(update: () => void) {
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
/** The document's theme. Frames share its saved value, so every open screen changes together. */
export const useDocumentMode = () => React.useSyncExternalStore(subscribeMode, () => document.documentElement.dataset.theme ?? "light");

/** How much a desktop screen shrinks to fit its place. */
function useScale(place: React.RefObject<HTMLElement | null>, active: boolean) {
  const [scale, setScale] = React.useState(1);
  React.useLayoutEffect(() => {
    const element = place.current;
    if (!element || !active) return;
    const measure = () => setScale(Math.min(1, element.clientWidth / desktop) || 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [place, active]);
  return active ? scale : 1;
}

function Frame({ title, caption, address, width, onMount }: {
  title: string;
  caption?: string;
  address: string;
  width: string;
  onMount: (frame: HTMLIFrameElement | null) => void;
}) {
  // A new address would load the screen again and lose what the reader did in it. Later themes
  // arrive as messages.
  const [source] = React.useState(address);
  const place = React.useRef<HTMLDivElement>(null);
  const scale = useScale(place, width === "desktop");
  return (
    <div className="template-frame">
      {caption && <p className="template-frame-name">{caption}</p>}
      <div ref={place} className="template-frame-view">
        <iframe ref={onMount} title={title} src={source} data-width={width}
          style={width === "desktop" ? { width: desktop, height: `${100 / scale}%`, transform: `scale(${scale})` } : undefined} />
      </div>
    </div>
  );
}

/**
 * A running template in one theme, or in the default and the edited theme side by side. Changing
 * the theme, its settings, the width or the comparison never reloads a screen that is already open.
 * With onSurfaceChange the reader also picks a surface style; until then each theme shows its own.
 */
export function TemplatePreview({ id, title, theme, onThemeChange, surface = null, onSurfaceChange, enhanced = false, onLayoutChange }: Pick<Template, "id" | "title"> & {
  theme: TemplateTheme;
  onThemeChange: (theme: TemplateTheme) => void;
  surface?: SurfaceStyle | null;
  enhanced?: boolean;
  onLayoutChange?: (enhanced: boolean) => void;
  onSurfaceChange?: (surface: SurfaceStyle) => void;
}) {
  const { settings } = useThemeEditor();
  const [width, setWidth] = React.useState("full");
  const mode = useDocumentMode();
  // While comparing, the screen opened first keeps the theme it had, so it stays where it is.
  const [compared, setCompared] = React.useState<TemplateTheme | null>(null);
  const shown = compared ?? theme;
  const other = compared && (compared === "default" ? "edited" : "default");
  const frames = React.useRef<Partial<Record<"first" | "second", HTMLIFrameElement>>>({});
  const scene = React.useRef<{ view?: string; empty: boolean }>({ empty: false });
  const themeText = (value: TemplateTheme) => (value === "edited" ? themeAddressText(settings) : null);
  const themes = { first: themeText(shown), second: other && themeText(other) };
  const latest = React.useRef({ themes, surface, enhanced });
  latest.current = { themes, surface, enhanced };
  const ownSurface = (value: TemplateTheme) => themeSurface(value === "edited" ? settings : null);
  // Two compared themes with a different style each: neither is the chosen one.
  const shownSurface = surface ?? (other && ownSurface(other) !== ownSurface(shown) ? "" : ownSurface(shown));

  React.useEffect(() => {
    for (const slot of ["first", "second"] as const) {
      const target = frames.current[slot]?.contentWindow;
      // A frame still loading asks for the theme once it is ready.
      if (target) sendUpdate(target, { theme: themes[slot], surface, enhanced });
    }
  }, [themes.first, themes.second, surface, enhanced]);

  React.useEffect(() => onUpdate((update, source) => {
    const slot = (["first", "second"] as const).find((name) => frames.current[name]?.contentWindow === source);
    if (!slot || !source) return;
    if (update.ready) {
      const { view, empty } = scene.current;
      sendUpdate(source as Window, { theme: latest.current.themes[slot], surface: latest.current.surface, enhanced: latest.current.enhanced });
      if (empty) sendUpdate(source as Window, { change: { situation: "showEmpty" } });
      if (view) sendUpdate(source as Window, { change: { view } });
      return;
    }
    const { change } = update;
    if (!change) return;
    // A screen opened later for the comparison starts here. The other situations pass with the next request.
    if ("view" in change) scene.current.view = change.view;
    else if (change.situation === "showEmpty") scene.current.empty = true;
    else if (change.situation === "restore") scene.current.empty = false;
    const target = frames.current[slot === "first" ? "second" : "first"]?.contentWindow;
    if (target) sendUpdate(target, { change });
  }), []);

  const frame = (slot: "first" | "second", value: TemplateTheme) => (
    <Frame key={slot} title={compared ? `${title} ${themeNames[value]} 미리보기` : `${title} 미리보기`}
      caption={compared ? (value === "edited" ? `${themeNames.edited} · ${settings.name}` : themeNames.default) : undefined}
      address={templateAddress(id, value === "edited" ? settings : null, undefined, surface, enhanced)} width={width}
      onMount={(element) => { if (element) frames.current[slot] = element; else delete frames.current[slot]; }} />
  );
  const list = [frame("first", shown), ...(other ? [frame("second", other)] : [])];
  return (
    <ExpandableExample label={`${title} 미리보기`}>
      <div className="template-preview">
        <div className="template-preview-bar">
          {onLayoutChange && (
            <Segmented size="sm" label={`${title} 화면 구성`} value={enhanced ? "enhanced" : "basic"}
              options={[{ value: "basic", label: "기본형" }, { value: "enhanced", label: "응용형" }]}
              onValueChange={(value) => onLayoutChange(value === "enhanced")} />
          )}
          {!compared && (
            <Segmented size="sm" label={`${title} 미리보기 테마`} value={theme} onValueChange={(value) => onThemeChange(value as TemplateTheme)} options={themeOptions} />
          )}
          <Switch label="두 테마 나란히 비교" checked={compared !== null} onChange={(event) => setCompared(event.target.checked ? theme : null)} />
          {onSurfaceChange && (
            <Segmented size="sm" label={`${title} 표면 스타일`} value={shownSurface} onValueChange={(value) => onSurfaceChange(value as SurfaceStyle)} options={surfaceOptions} />
          )}
          <Segmented size="sm" label={`${title} 미리보기 너비`} value={width} onValueChange={setWidth} options={widths} />
          <Segmented size="sm" label={`${title} 라이트·다크`} value={mode} options={modeOptions}
            onValueChange={(value) => window.IdenfluTheme.set(value as ThemeMode)} />
        </div>
        {/* The default theme always comes first. Adding a frame never moves the one already open. */}
        <div className="template-preview-stage" data-compared={compared ? "" : undefined} data-width={width}>
          {compared === "edited" ? list.reverse() : list}
        </div>
        <p className="site-caption">
          {compared
            ? "메뉴와 예제 상황은 두 화면에서 함께 바뀝니다. 저장하지 않은 입력이 있는 화면은 그대로 둡니다. 입력하거나 처리한 결과는 화면마다 따로 남으며, 예제 상황의 ‘처음 데이터로 되돌리기’를 누르면 두 화면이 같은 데이터로 돌아갑니다."
            : `${onSurfaceChange ? "테마와 표면 스타일, 너비를" : "테마와 너비를"} 바꿔도 화면에 입력한 내용은 그대로입니다. 라이트·다크는 문서와 함께 바뀝니다.`}
        </p>
      </div>
    </ExpandableExample>
  );
}
