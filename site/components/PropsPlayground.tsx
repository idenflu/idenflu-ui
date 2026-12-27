import * as React from "react";
import { Button, CodeBlock, CodeBlockHighlightContext, Segmented, Select, Switch, Tabs } from "@idenflu/idf-ui-react";
import { documentHref, parseDocumentHash } from "../document-routes";
import { PreviewWidth, type PreviewStage } from "./PreviewWidth";
import type { PlaygroundProblem } from "./playground-code";

type CodeTools = typeof import("./playground-code");

export type PlaygroundValues = Readonly<Record<string, string | boolean>>;

export type PlaygroundOption = { value: string; label?: string };

export type PlaygroundControl<V extends PlaygroundValues> = {
  /** The value the control changes, usually the prop of the same name. */
  name: keyof V & string;
  /** Visible name; defaults to name, so a prop reads as it is written in the code. */
  label?: string;
  /**
   * Choices of a string value. Up to four are shown at once with Segmented, more in a
   * Select. Omit them for a boolean value, which uses a Switch.
   */
  options?: readonly PlaygroundOption[];
  /**
   * Shows the control only while another control has one of these values, such as the
   * options of one shape. Changing that control returns this one to its default.
   */
  belongsTo?: { name: keyof V & string; values: readonly string[] };
};

/** The editor, or the states of the component beside each other. */
export type PlaygroundView = {
  tab: "edit" | "states";
  /** The control whose choices are the columns. A component without it uses its own first one. */
  by: string;
  /** Shows the light and the dark theme beside each other. */
  both: boolean;
};
export const editView: PlaygroundView = { tab: "edit", by: "", both: false };

export type PlaygroundComparisonProps = {
  label: string;
  controls: readonly PlaygroundControl<PlaygroundValues>[];
  defaults: PlaygroundValues;
  values: PlaygroundValues;
  view: PlaygroundView;
  onViewChange: (view: PlaygroundView) => void;
  /** Copies a link to the comparison on screen. */
  onShare: () => void;
  shareMessage: string;
  /** The reader's own code is open in the editor. It has no values to compare. */
  editing: boolean;
  children: (values: PlaygroundValues) => React.ReactNode;
};

/** Code the reader wrote, with the last version that ran, to return to when it does not. */
export type PlaygroundDraft = { code: string; worked: string };

/** What the playground page adds to the editors. Component documents render them without it. */
export type PlaygroundHost = {
  /** The route of the page. Its addresses show one editor each, or none by name. */
  route: string;
  /** The last values of each editor by its label, kept while another editor is shown. */
  values: Map<string, PlaygroundValues>;
  /** The view on screen, kept while another editor is chosen. */
  view: { current: PlaygroundView };
  /** Code being written, by the editor's label. It stays in memory: a reload drops it, and nothing stores or shares it. */
  drafts: Map<string, PlaygroundDraft>;
  /** The states view. It downloads its samples when it is first shown. */
  Comparison: React.ComponentType<PlaygroundComparisonProps>;
  /** Attributes of the preview, such as the theme it is shown in. They never reach the copied code. */
  stage?: PreviewStage;
};
export const PlaygroundHostContext = React.createContext<PlaygroundHost | null>(null);

type AttributeValue = string | number | boolean | undefined;

/**
 * JSX attributes in the order given, for the copied code. A string becomes name="value",
 * true a bare name and a number name={n}. Only undefined leaves the prop at its default.
 */
export function jsxAttributes(props: Readonly<Record<string, AttributeValue>>) {
  return Object.entries(props)
    .map(([name, value]) => {
      if (value === true) return ` ${name}`;
      if (value === false || typeof value === "number") return ` ${name}={${value}}`;
      if (typeof value !== "string") return "";
      return value.includes('"') ? ` ${name}={${JSON.stringify(value)}}` : ` ${name}="${value}"`;
    })
    .join("");
}

export function isControlShown<V extends PlaygroundValues>({ belongsTo }: PlaygroundControl<V>, values: V) {
  return !belongsTo || belongsTo.values.includes(String(values[belongsTo.name]));
}

/** The values after one control changes. Options that belonged to its old value are dropped. */
export function changePlaygroundValue<V extends PlaygroundValues>(
  values: V, name: keyof V & string, value: string | boolean, controls: readonly PlaygroundControl<V>[], defaults: V,
): V {
  if (values[name] === value) return values;
  const next: Record<string, string | boolean> = { ...values, [name]: value };
  for (const control of controls) if (control.belongsTo?.name === name) next[control.name] = defaults[control.name];
  // An option of an option that went away goes with it.
  for (const control of controls) if (!isControlShown(control, next as V)) next[control.name] = defaults[control.name];
  return next as V;
}

/**
 * The settings of a shared link: the value of every shown control, defaults included, so a link opens the
 * same combination even over an edited page. Nothing else on the page is written.
 */
export function writePlaygroundSettings<V extends PlaygroundValues>(values: V, controls: readonly PlaygroundControl<V>[]) {
  const settings = new URLSearchParams();
  for (const control of controls) if (isControlShown(control, values)) settings.set(control.name, String(values[control.name]));
  return settings.toString();
}

/**
 * Values of a shared link. Unknown names are ignored; a missing or unsupported value, or one
 * whose control is not shown for this combination, is the default.
 */
export function readPlaygroundSettings<V extends PlaygroundValues>(text: string, controls: readonly PlaygroundControl<V>[], defaults: V): V {
  const settings = new URLSearchParams(text);
  const values: Record<string, string | boolean> = { ...defaults };
  for (const { name, options } of controls) {
    const value = settings.get(name);
    if (value == null) continue;
    if (options) {
      if (options.some((option) => option.value === value)) values[name] = value;
    } else if (value === "true" || value === "false") values[name] = value === "true";
  }
  for (const control of controls) if (!isControlShown(control, values as V)) values[control.name] = defaults[control.name];
  return values as V;
}

/**
 * The states view in the settings of a link or a history entry. Its names start with _, so no
 * control has them, and an editor that has no such view, as in a document, ignores them.
 */
export function writePlaygroundView(settings: string, { tab, by, both }: PlaygroundView) {
  if (tab !== "states") return settings;
  const view = new URLSearchParams({ _view: tab, ...(by && { _by: by }), ...(both && { _themes: "both" }) }).toString();
  return settings ? `${settings}&${view}` : view;
}
export function readPlaygroundView(text: string | undefined, current: PlaygroundView = editView): PlaygroundView {
  const settings = new URLSearchParams(text);
  // The editor has no use for the columns, so they stay as they were for the next comparison.
  if (settings.get("_view") !== "states") return { ...current, tab: "edit" };
  return { tab: "states", by: settings.get("_by") ?? "", both: settings.get("_themes") === "both" };
}

/** The part of an address meant for one editor, or null when it opens another section. */
function addressFor(section: string, url: string) {
  const address = parseDocumentHash(new URL(url).hash);
  // Section links use the id of the section or of its heading.
  return address.section?.replace(/-title$/, "") === section ? { settings: address.playgroundProps } : null;
}

/**
 * What a history entry of the playground page shows: the editor by its section id and the values
 * the reader left there, written like a shared link. It stays out of the address, so a link still
 * carries only what was shared. The id tells the entry apart from another with the same address.
 */
type PlaygroundEntry = { id: string; editor: string; settings: string };
const entryKey = "playgroundEntry";
export function readPlaygroundEntry(): PlaygroundEntry | null {
  const entry = history.state?.[entryKey];
  return typeof entry?.id === "string" && typeof entry.editor === "string" && typeof entry.settings === "string" ? entry : null;
}
let entries = 0;
const newEntryId = () => `${Date.now()}-${entries++}`;

/**
 * Edits a component's props in place. The preview, the TSX shown below it and the copied
 * code follow the same values, and 기본값으로 되돌리기 restores the defaults together with
 * the preview's own state. 링크 복사 shares the values as an address of the Section around the
 * editor, so give each editor its own Section whose id ends in -playground. The editor itself is documentation only: code() returns a
 * standalone module that does not include it.
 *
 * With editable, 코드 직접 수정 opens that code in an editor and the preview runs what the
 * reader writes. The controls are locked meanwhile, because written code cannot be read back
 * into values. 되돌리기 drops it. A shared link never carries it.
 *
 * On the playground page every editor is editable and has a second view, 상태 비교, with the
 * states of the component for the same values.
 */
export function PropsPlayground<V extends PlaygroundValues>({
  label,
  minPreviewWidth,
  widePreview = false,
  controls,
  defaults,
  code,
  editable = false,
  children,
}: {
  /** Component name, such as Button. Names the editor, its preview and its code. */
  label: string;
  /** Smallest usable width in pixels for an example with fixed-width controls. */
  minPreviewWidth?: number;
  /** Puts the controls below the preview, for a component that changes in a narrow one. */
  widePreview?: boolean;
  controls: readonly PlaygroundControl<V>[];
  /** Initial values. Use the defaults of the component's public API. */
  defaults: V;
  /** Copy-ready TSX for the values, with its imports, state and events. */
  code: (values: V) => string;
  /**
   * Lets readers rewrite the code in the component's document too. The playground page always
   * does, so the code of every editor must run on its own, with only public imports.
   */
  editable?: boolean;
  /** The live example for the values. It is mounted again when the values are reset. */
  children: (values: V) => React.ReactNode;
}) {
  const host = React.useContext(PlaygroundHostContext);
  const [values, setValues] = React.useState<V>(() => (host?.values.get(label) as V | undefined) ?? defaults);
  // Restoring the defaults also clears what the reader did in the preview, such as a toggle.
  const [generation, setGeneration] = React.useState(0);
  const root = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const [linkMessage, setLinkMessage] = React.useState("");
  const linkRequest = React.useRef(0);
  const [view, setView] = React.useState<PlaygroundView>(() => host?.view.current ?? editView);
  const [editing, setEditing] = React.useState<{ tools: CodeTools; code: string; worked: string } | null>(null);
  const [problem, setProblem] = React.useState<PlaygroundProblem | null>(null);
  const [toolMessage, setToolMessage] = React.useState("");
  const [loadingTools, setLoadingTools] = React.useState(false);
  const editButton = React.useRef<HTMLButtonElement>(null);
  const palette = React.useContext(CodeBlockHighlightContext);
  const kept = host?.values;
  const route = host?.route;
  React.useEffect(() => {
    kept?.set(label, values);
  }, [kept, label, values]);
  const latest = React.useRef({ controls, defaults, values, view });
  latest.current = { controls, defaults, values, view };
  /** The history entry on screen. Only the playground page fills it. */
  const entry = React.useRef("");
  /** Keeps values and the view on the entry, unless the address already moved on to something else. */
  const keepOnEntry = ({ values, view }: { values: V; view: PlaygroundView }) => {
    if (!entry.current || readPlaygroundEntry()?.id !== entry.current) return;
    const { editor } = readPlaygroundEntry()!;
    history.replaceState({ ...history.state, [entryKey]: { id: entry.current, editor, settings: writePlaygroundView(writePlaygroundSettings(values, controls), view) } }, "");
  };

  const showView = (next: PlaygroundView) => {
    latest.current.view = next;
    if (host) host.view.current = next;
    setView(next);
  };
  const changeView = (next: PlaygroundView) => {
    showView(next);
    keepOnEntry(latest.current);
  };

  // A shared link sets the values before the first paint and when the address changes in place.
  React.useLayoutEffect(() => {
    const section = root.current?.closest("section[id]")?.id;
    if (!section) return;
    const open = (settings?: string) => {
      const { controls, defaults } = latest.current;
      setValues(settings ? readPlaygroundSettings(settings, controls, defaults) : defaults);
      setGeneration((value) => value + 1);
      setEditing(null);
    };
    if (route) {
      let shared: string | undefined;
      const show = (first = false) => {
        const address = parseDocumentHash(location.hash);
        if (address.path !== route || (address.section && !addressFor(section, location.href))) return;
        const visited = readPlaygroundEntry();
        if (visited && visited.editor !== section) return;
        // popstate and hashchange both report one move.
        if (visited && visited.id === entry.current) return;
        // Back and Forward return to what the reader left. A new visit follows its link; without
        // settings it keeps the values on screen, or drops those of a link opened just before.
        const settings = visited?.settings ?? address.playgroundProps;
        const leavesLink = !first && !!address.section && !!shared;
        if (settings || leavesLink) open(settings);
        const shownView = visited || address.playgroundProps || leavesLink
          ? readPlaygroundView(settings, latest.current.view)
          : latest.current.view;
        showView(shownView);
        shared = address.playgroundProps;
        entry.current = visited?.id ?? newEntryId();
        if (visited) return;
        const { controls, defaults, values } = latest.current;
        const shown = settings ? readPlaygroundSettings(settings, controls, defaults) : leavesLink ? defaults : values;
        history.replaceState({ ...history.state, [entryKey]: { id: entry.current, editor: section, settings: writePlaygroundView(writePlaygroundSettings(shown, controls), shownView) } }, "");
      };
      const move = () => show();
      show(true);
      window.addEventListener("popstate", move);
      window.addEventListener("hashchange", move);
      return () => {
        window.removeEventListener("popstate", move);
        window.removeEventListener("hashchange", move);
      };
    }
    const settings = addressFor(section, location.href)?.settings;
    if (settings) open(settings);
    const change = (event: HashChangeEvent) => {
      const next = addressFor(section, event.newURL);
      if (!next) return;
      // Going back from a shared link to the plain section address returns to the defaults.
      // A plain link from elsewhere, such as the contents, keeps what the reader chose.
      if (next.settings || addressFor(section, event.oldURL)?.settings) open(next.settings);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [route]);

  // The message describes the link of the values on screen, also when copying ends late.
  React.useEffect(() => {
    linkRequest.current++;
    setLinkMessage("");
  }, [values, generation, view]);
  const copyLink = async (view: PlaygroundView) => {
    const request = ++linkRequest.current;
    setLinkMessage("");
    let message = "링크를 복사하지 못했습니다.";
    try {
      const section = root.current?.closest("section[id]")?.id;
      if (section) {
        const { path } = parseDocumentHash(location.hash);
        const link = new URL(location.href);
        link.search = "";
        link.hash = documentHref(path, `${section}-title`, writePlaygroundView(writePlaygroundSettings(values, controls), view));
        await navigator.clipboard.writeText(link.href);
        message = "링크를 복사했습니다.";
      }
    } catch {
      // The failure message stays.
    }
    if (request === linkRequest.current) setLinkMessage(message);
  };

  const draft = editing ? undefined : host?.drafts.get(label);
  /** Opens the code of the chosen props, or what the reader wrote before. */
  const edit = async ({ code: text, worked }: PlaygroundDraft = { code: code(values), worked: code(values) }) => {
    setToolMessage("");
    setLoadingTools(true);
    try {
      const tools = await import("./playground-code");
      setProblem(null);
      setEditing({ tools, code: text, worked });
    } catch {
      setToolMessage("편집기를 불러오지 못했습니다. 다시 시도해주세요.");
    }
    setLoadingTools(false);
  };
  const write = (change: Partial<PlaygroundDraft>) => setEditing((current) => {
    if (!current) return current;
    const next = { ...current, ...change };
    // Opening the editor is not writing, so only changed code is kept for later.
    if (change.code !== undefined || host?.drafts.has(label)) host?.drafts.set(label, { code: next.code, worked: next.worked });
    return next;
  });
  const discard = () => {
    host?.drafts.delete(label);
    setEditing(null);
    setToolMessage("");
    setGeneration((value) => value + 1);
    // The editor and its buttons are gone, so focus returns to where editing began.
    requestAnimationFrame(() => editButton.current?.focus());
  };
  const copyCode = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setToolMessage("코드를 복사했습니다.");
    } catch {
      setToolMessage("코드를 복사하지 못했습니다.");
    }
  };

  const choose = (next: V) => {
    latest.current.values = next;
    setValues(next);
    keepOnEntry(latest.current);
  };
  const update = (name: keyof V & string, value: string | boolean) =>
    choose(changePlaygroundValue(latest.current.values, name, value, controls, defaults));
  const reset = () => {
    choose(defaults);
    setGeneration((value) => value + 1);
  };
  const isChanged = (name: keyof V & string) => values[name] !== defaults[name];
  const shown = controls.filter((control) => isControlShown(control, values));
  const changed = shown.filter((control) => isChanged(control.name)).length;

  const editor = (
    <>
      <div className="site-playground-workspace" data-wide={widePreview || undefined}>
        {/* The width belongs to the frame: resizing keeps the values, and resetting them keeps the width. */}
        <PreviewWidth
          minWidth={minPreviewWidth}
          label={`${label} 미리보기 너비`}
          region={`${label} 미리보기`}
          className="site-playground-canvas"
          areaClassName="site-playground-preview"
          stage={host?.stage}
        >
          {editing
            ? <editing.tools.PlaygroundCodePreview code={editing.code} worked={editing.worked} onWorked={(worked) => write({ worked })} onProblem={setProblem} />
            : <React.Fragment key={generation}>{children(values)}</React.Fragment>}
        </PreviewWidth>
        {/* Written code cannot be read back into values. The playground page gives the room to the code. */}
        {!(host && editing) && <div className="site-playground-controls" role="group" aria-label={`${label} 속성`}>
          {shown.map((control) => {
            const name = control.label ?? control.name;
            // A prop name is shown as code; a descriptive label, such as 동작, as text.
            const nameClass = control.label ? undefined : "site-playground-code-name";
            const value = values[control.name];
            const initial = defaults[control.name];
            const options = control.options?.map((option) => ({ value: option.value, label: option.label ?? option.value }));
            const describedBy = isChanged(control.name) ? `${id}-${control.name}-changed` : undefined;
            const initialName = options
              ? options.find((option) => option.value === initial)?.label ?? String(initial)
              : initial ? "켜짐" : "꺼짐";
            const mark = describedBy && (
              <span id={describedBy} className="site-playground-changed">변경됨 · 기본값 {initialName}</span>
            );
            if (!options) {
              return (
                <div key={control.name} className="site-playground-control site-playground-heading">
                  <Switch
                    classNames={{ label: nameClass }}
                    label={name}
                    checked={value === true}
                    disabled={!!editing}
                    aria-describedby={describedBy}
                    onChange={(event) => update(control.name, event.currentTarget.checked)}
                  />
                  {mark}
                </div>
              );
            }
            return (
              <div key={control.name} className="site-playground-control site-playground-choice">
                <div className="site-playground-heading">
                  {/* The control below has the same accessible name. */}
                  <span className={["site-playground-name", nameClass].filter(Boolean).join(" ")} aria-hidden="true">{name}</span>
                  {mark}
                </div>
                {options.length > 4 ? (
                  <Select
                    className="site-playground-select"
                    label={name}
                    hideLabel
                    value={String(value)}
                    options={options}
                    disabled={!!editing}
                    aria-describedby={describedBy}
                    onValueChange={(next) => update(control.name, next)}
                  />
                ) : (
                  <Segmented
                    // Segmented has no aria-describedby prop, so its group gets the attribute here.
                    ref={(group) => {
                      if (describedBy) group?.setAttribute("aria-describedby", describedBy);
                      else group?.removeAttribute("aria-describedby");
                    }}
                    label={name}
                    size="sm"
                    value={String(value)}
                    options={options}
                    disabled={!!editing}
                    onValueChange={(next) => update(control.name, next)}
                  />
                )}
              </div>
            );
          })}
          <div className="site-playground-reset">
            <Button variant="outline" color="secondary" size="sm" disabled={!!editing} onClick={reset}>
              기본값으로 되돌리기
            </Button>
            <Button variant="outline" color="secondary" size="sm" disabled={!!editing} onClick={() => copyLink(editView)}>
              링크 복사
            </Button>
            <span className="site-caption" role="status">
              {editing ? "코드를 고치는 동안에는 속성을 바꿀 수 없습니다. 되돌리면 이 속성으로 돌아갑니다." : changed ? `기본값과 다른 속성 ${changed}개` : "기본값입니다."}
            </span>
            <span className="site-caption" role="status">{linkMessage}</span>
          </div>
        </div>}
      </div>
      {editing ? (
        <div className="site-playground-editor">
          {/* The frame and the header look like the CodeBlock they replace. */}
          <div className="site-playground-code" data-palette={palette || undefined} role="group" aria-label={`${label} 코드 직접 수정`}>
            <div className="site-playground-editor-header">
              <span className="site-playground-language">
                tsx
                <span role="status">{toolMessage}</span>
              </span>
              <span className="site-playground-editor-actions">
                <Button variant="ghost" color="secondary" size="sm" onClick={() => copyCode(editing.code)}>코드 복사</Button>
                <Button variant="outline" color="secondary" size="sm" onClick={discard}>되돌리기</Button>
              </span>
            </div>
            <editing.tools.PlaygroundCodeEditor
              label={`${label} 코드 편집기`}
              describedBy={`${id}-editor-help`}
              initialCode={editing.code}
              onChange={(next) => {
                setToolMessage("");
                write({ code: next });
              }}
            />
          </div>
          <div className="site-playground-problem" role="status">
            {problem && <>
              <strong>{problem.text}</strong>
              {problem.stale && <span>마지막으로 정상 실행한 화면을 표시하고 있습니다.</span>}
            </>}
          </div>
          {host && <p className="site-caption">
            입력하면 미리보기에 바로 반영합니다. 고치는 동안에는 속성을 바꿀 수 없으며, 되돌리기를 누르면 고른 속성의 코드로 돌아갑니다. 다른 컴포넌트를 보고 와도 고치던 코드는 남지만, 페이지를 새로 고치면 사라집니다.
          </p>}
          <p id={`${id}-editor-help`} className="site-caption">
            직접 작성했거나 내용을 확인한 코드만 입력하세요. 입력한 코드는 이 페이지의 권한으로 바로 실행됩니다. Tab을 누르면 편집기에서 나갑니다. 줄 들여쓰기는 Ctrl+]와 Ctrl+[(Mac은 ⌘]와 ⌘[)를 사용합니다. 고친 코드는 이 화면에서만 실행하며 저장하거나 공유 링크에 담지 않습니다.
          </p>
        </div>
      ) : (
        <div className="site-playground-source">
          {(editable || host) && (
            <div className="site-playground-edit">
              {draft && <span className="site-caption">이 컴포넌트에서 고치던 코드가 있습니다. 이어서 수정하면 그 코드를 다시 실행합니다.</span>}
              {draft && <Button variant="outline" size="sm" loading={loadingTools} onClick={() => edit(draft)}>이어서 수정</Button>}
              <Button ref={editButton} variant="outline" color="secondary" size="sm" loading={loadingTools} onClick={() => {
                host?.drafts.delete(label);
                void edit();
              }}>
                {draft ? "고친 코드를 버리고 새로 수정" : "코드 직접 수정"}
              </Button>
              <span className="site-caption" role="status">{toolMessage}</span>
            </div>
          )}
          <CodeBlock code={code(values)} language="tsx" copy maxHeight={480} aria-label={`${label} 조합 코드`} />
        </div>
      )}
    </>
  );
  const name = `${label} 조합 편집기`;
  if (!host) return <div ref={root} className="site-playground" data-document-example="" role="group" aria-label={name}>{editor}</div>;
  const { Comparison } = host;
  const panel = (tab: PlaygroundView["tab"]) => ({
    id: `${id}-${tab}`, role: "tabpanel", "aria-labelledby": `${id}-${tab}-tab`, hidden: view.tab !== tab,
  });
  const tab = (value: PlaygroundView["tab"], text: string) => ({ value, label: text, tabId: `${id}-${value}-tab`, panelId: `${id}-${value}` });
  return (
    <div ref={root} className="site-playground" data-document-example="" role="group" aria-label={name}>
      <Tabs
        label={`${label} 보기`}
        value={view.tab}
        onValueChange={(value) => changeView({ ...view, tab: value as PlaygroundView["tab"] })}
        items={[tab("edit", "속성과 코드"), tab("states", "상태 비교")]}
      />
      {/* The editor stays mounted, so the preview's state, its width and written code are still there. */}
      <div {...panel("edit")} className="site-playground-panel" data-writing={editing ? "" : undefined}>{editor}</div>
      <div {...panel("states")} className="site-playground-panel">
        {view.tab === "states" && (
          <Comparison
            label={label}
            controls={controls as unknown as readonly PlaygroundControl<PlaygroundValues>[]}
            defaults={defaults}
            values={values}
            view={view}
            onViewChange={changeView}
            onShare={() => copyLink(view)}
            shareMessage={linkMessage}
            editing={!!editing}
          >
            {(next) => children(next as V)}
          </Comparison>
        )}
      </div>
    </div>
  );
}
