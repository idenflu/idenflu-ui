import * as React from "react";
import * as JsxRuntime from "react/jsx-runtime";
import * as Library from "@idenflu/idf-ui-react";
import * as DynamicIcons from "@idenflu/idf-ui-react/icons/dynamic";
import * as IconNames from "@idenflu/idf-ui-react/icons/names";
import * as Icons from "@idenflu/idf-ui-react/icons";
import { transform } from "sucrase";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { HighlightStyle, bracketMatching, indentOnInput, syntaxHighlighting } from "@codemirror/language";
import { javascript, tsxLanguage } from "@codemirror/lang-javascript";
import { tags } from "@lezer/highlight";

// PropsPlayground loads this file only when a reader starts editing, so a page never
// downloads the editor or the compiler by itself. Edited code runs in the reader's own
// page and nowhere else: it is not stored and not part of a shared link.

/**
 * Name of the edited module in stack traces, which tells its errors from those of the page. Each
 * preview has its own, because a document can have several editors open at once.
 */
let previews = 0;
const newFileName = () => `playground-example-${++previews}.tsx`;

export type PlaygroundProblem = {
  /** Kind, line and cause in one line. */
  text: string;
  /** The preview shows the last code that ran instead of the current one. */
  stale: boolean;
};

class PlaygroundCodeError extends Error {
  constructor(readonly title: string, message: string, readonly line?: number) {
    super(message);
  }
}

const importable = new Map<string, object>([
  ["react", React],
  ["@idenflu/idf-ui-react", Library],
  ["@idenflu/idf-ui-react/icons", Icons],
  ["@idenflu/idf-ui-react/icons/dynamic", DynamicIcons],
  ["@idenflu/idf-ui-react/icons/names", IconNames],
]);
// The page already has these styles.
const styleSheets = new Set(["@idenflu/idf-ui-react/styles.css", "@idenflu/idf-ui-react/normalize.css"]);

/** A misspelled import is undefined, which React would report as an unnamed invalid element. */
function checked(name: string, module: object) {
  return new Proxy(module, {
    get(target, key, receiver) {
      if (typeof key === "string" && !(key in target) && key !== "__esModule" && key !== "default")
        throw new PlaygroundCodeError("가져오기 오류", `${name}에서 찾을 수 없는 이름입니다: ${key}`);
      return Reflect.get(target, key, receiver);
    },
  });
}

function load(name: string): object {
  if (name === "react/jsx-runtime") return JsxRuntime;
  if (styleSheets.has(name)) return {};
  const module = importable.get(name);
  if (module) return checked(name, module);
  throw new PlaygroundCodeError(
    "가져오기 오류",
    `사용할 수 없는 경로입니다: ${name}. ${[...importable.keys()].join(", ")}만 가져올 수 있습니다.`,
  );
}

// A loop that never ends would freeze the page together with the code that caused it.
const loopLimit = 1000;
let loopStarted = 0;
function checkLoop() {
  const now = performance.now();
  if (!loopStarted) {
    loopStarted = now;
    // The page is responsive again as soon as a timer runs, so the next loop has its own time.
    setTimeout(() => { loopStarted = 0; });
  } else if (now - loopStarted > loopLimit) {
    loopStarted = 0;
    throw new PlaygroundCodeError("실행 오류", "반복이 1초 넘게 끝나지 않아 실행을 멈췄습니다. 끝나는 조건을 확인해주세요.");
  }
}

/** Calls the check at the start of every loop body, on the same line, so lines keep their numbers. */
export function guardLoops(code: string, check = "__checkLoop") {
  const inserts: { at: number; text: string }[] = [];
  tsxLanguage.parser.parse(code).iterate({
    enter({ name, node }) {
      if (!/^(For|While|Do)Statement$/.test(name)) return;
      const body = name === "DoStatement" ? node.firstChild?.nextSibling : node.lastChild;
      if (!body) return;
      if (body.name === "Block") inserts.push({ at: body.from + 1, text: `${check}();` });
      else inserts.push({ at: body.from, text: `{${check}();` }, { at: body.to, text: "}" });
    },
  });
  // From the end, so earlier positions stay valid. An outer body opens before the one inside it.
  return inserts.map((insert, order) => ({ ...insert, order })).sort((a, b) => b.at - a.at || b.order - a.order)
    .reduce((text, { at, text: added }) => text.slice(0, at) + added + text.slice(at), code);
}

const isComponent = (value: unknown): value is React.ComponentType =>
  typeof value === "function" || (typeof value === "object" && value !== null && "$$typeof" in value);

/** Compiles a TSX module and returns the component it exports. Lines keep their numbers. */
export function compilePlaygroundCode(code: string, fileName = "playground-example.tsx"): React.ComponentType {
  const compile = (text: string) => transform(text, {
    transforms: ["typescript", "jsx", "imports"], jsxRuntime: "automatic", production: true, filePath: fileName,
  }).code;
  let output: string;
  try {
    // Errors are reported for the code as it was written.
    output = compile(code);
    try {
      output = compile(guardLoops(code));
    } catch {
      // Code the editor's parser reads differently runs as it is.
    }
  } catch (error) {
    const { message, loc } = error as Error & { loc?: { line: number } };
    throw new PlaygroundCodeError("문법 오류", message.replace(/^Error transforming [^:]+: /, "").replace(/ \(\d+:\d+\)$/, ""), loc?.line);
  }
  let run: (
    require: typeof load, module: { exports: Record<string, unknown> }, exports: Record<string, unknown>, check: typeof checkLoop,
  ) => void;
  try {
    // An indirect eval sees only globals, and unlike new Function it adds no lines of its own.
    run = (0, eval)(`(function (require, module, exports, __checkLoop) {${output}\n})\n//# sourceURL=${fileName}`);
  } catch (error) {
    throw new PlaygroundCodeError("문법 오류", (error as Error).message);
  }
  const module = { exports: {} as Record<string, unknown> };
  run(load, module, module.exports, checkLoop);
  const named = Object.entries(module.exports).find(([name, value]) => /^[A-Z]/.test(name) && isComponent(value))?.[1];
  const component = module.exports.default ?? named;
  if (!isComponent(component))
    throw new PlaygroundCodeError("실행 오류", "표시할 컴포넌트가 없습니다. 컴포넌트 함수 앞에 export를 붙여주세요.");
  return component;
}

// React's production build replaces its messages with a number.
const reactErrors: Readonly<Record<string, string>> = {
  31: "객체는 화면에 바로 표시할 수 없습니다. 문자열이나 요소로 바꿔주세요.",
  130: "컴포넌트가 아닌 값을 요소로 사용했습니다. 이름과 import를 확인해주세요.",
  185: "상태를 계속 바꾸고 있어 실행을 멈췄습니다.",
  301: "렌더링 중에 상태를 계속 바꾸고 있어 실행을 멈췄습니다.",
};

function describe(error: unknown, fileName: string) {
  const { message, stack } = error instanceof Error ? error : { message: String(error), stack: "" };
  const code = /^Minified React error #(\d+)/.exec(message)?.[1];
  const line = error instanceof PlaygroundCodeError && error.line
    ? error.line
    : Number(new RegExp(`${fileName}:(\\d+)`).exec(stack ?? "")?.[1]);
  return [
    error instanceof PlaygroundCodeError ? error.title : "실행 오류",
    line ? `${line}번째 줄` : "",
    code ? reactErrors[code] ?? `React 오류 ${code} · https://react.dev/errors/${code}` : message,
  ].filter(Boolean).join(" · ");
}

class Boundary extends React.Component<{ onError: (error: unknown) => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    this.props.onError(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Reports that the code beside it was shown. An error in an effect unmounts this first. */
function Settled({ onSettled }: { onSettled: () => void }) {
  React.useEffect(() => {
    const timer = setTimeout(onSettled);
    return () => clearTimeout(timer);
  }, []);
  return null;
}

/** restored marks a component shown again after newer code failed. */
type Run = { id: number; code: string; Component: React.ComponentType; restored: boolean };

/**
 * Shows the component of the edited code. Code that does not compile or render leaves the
 * last working one in place and reports why.
 */
export function PlaygroundCodePreview({ code, worked, onWorked, onProblem }: {
  code: string;
  /** Code that ran before, shown when the first code here does not. */
  worked: string;
  onWorked: (code: string) => void;
  onProblem: (problem: PlaygroundProblem | null) => void;
}) {
  const [fileName] = React.useState(newFileName);
  const ids = React.useRef(0);
  const working = React.useRef<Run | null>(null);
  const [run, setRun] = React.useState<Run | null>(null);
  const latest = React.useRef({ onProblem, onWorked });
  latest.current = { onProblem, onWorked };
  const start = (code: string, Component: React.ComponentType, restored = false) => setRun({ id: ++ids.current, code, Component, restored });

  React.useLayoutEffect(() => {
    const compile = () => {
      try {
        start(code, compilePlaygroundCode(code, fileName));
      } catch (error) {
        latest.current.onProblem({ text: describe(error, fileName), stale: true });
        // Code opened again may be broken from the start.
        if (!ids.current && worked !== code) start(worked, compilePlaygroundCode(worked, fileName), true);
      }
    };
    // The first code replaces the preview at once; later ones wait for a pause in typing.
    if (!ids.current) return compile();
    const timer = setTimeout(compile, 250);
    return () => clearTimeout(timer);
  }, [code]);

  // Event handlers and promises fail outside of React's error boundary.
  React.useEffect(() => {
    const report = (error: unknown) => {
      if (error instanceof Error && error.stack?.includes(fileName))
        latest.current.onProblem({ text: describe(error, fileName), stale: false });
    };
    const onError = (event: ErrorEvent) => report(event.error);
    const onRejection = (event: PromiseRejectionEvent) => report(event.reason);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  if (!run) return null;
  const { Component } = run;
  return (
    <Boundary
      key={run.id}
      onError={(error) => {
        // A component that worked before starts over. It has to settle again to be reused.
        const previous = working.current;
        working.current = null;
        const first = !previous && !run.restored && worked !== run.code;
        latest.current.onProblem({ text: describe(error, fileName), stale: !!previous || first });
        if (previous) start(previous.code, previous.Component, true);
        else if (first) start(worked, compilePlaygroundCode(worked, fileName), true);
        else setRun(null);
      }}
    >
      <Component />
      <Settled
        onSettled={() => {
          working.current = run;
          // The message about the code in the editor stays while an earlier component is shown.
          if (run.restored) return;
          latest.current.onProblem(null);
          latest.current.onWorked(run.code);
        }}
      />
    </Boundary>
  );
}

// Same colors as CodeBlock, which defines them on the frame around the editor.
const colors = HighlightStyle.define([
  { tag: [tags.keyword, tags.modifier, tags.operatorKeyword], color: "var(--site-code-keyword)" },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.typeName, tags.className, tags.tagName], color: "var(--site-code-function)" },
  { tag: [tags.propertyName, tags.attributeName], color: "var(--site-code-property)" },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: "var(--site-code-string)" },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: "var(--site-code-number)" },
  { tag: tags.comment, color: "var(--site-code-comment)" },
  { tag: [tags.punctuation, tags.bracket, tags.angleBracket, tags.operator], color: "var(--site-code-punctuation)" },
]);

const theme = EditorView.theme({
  "&": { maxHeight: "var(--site-playground-editor-height, 480px)", backgroundColor: "transparent", color: "var(--ids-text)" },
  // Drawn above the line numbers, which would cover one side of an outline.
  "&.cm-focused": { outline: "none" },
  "&.cm-focused::after": {
    content: "''", position: "absolute", inset: "0", zIndex: "300", border: "2px solid var(--ids-focus)", pointerEvents: "none",
  },
  ".cm-scroller": { fontFamily: "inherit", lineHeight: "inherit" },
  ".cm-content": { padding: "var(--ids-space-03) 0", caretColor: "var(--ids-text)" },
  ".cm-line": { padding: "0 var(--ids-space-03)" },
  ".cm-gutters": { backgroundColor: "var(--ids-surface)", color: "var(--ids-text-secondary)", borderRight: "1px solid var(--ids-border-subtle)" },
  "&.cm-focused .cm-matchingBracket": { backgroundColor: "var(--ids-surface-selected)", color: "inherit" },
});

/**
 * Text editor for the code. Tab is not bound, so it leaves the editor like any other field.
 * The value is read once; the editor owns the text and its history from then on.
 */
export function PlaygroundCodeEditor({ label, describedBy, initialCode, onChange }: {
  label: string;
  describedBy: string;
  initialCode: string;
  onChange: (code: string) => void;
}) {
  const host = React.useRef<HTMLDivElement>(null);
  const latest = React.useRef(onChange);
  latest.current = onChange;
  React.useEffect(() => {
    const view = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: initialCode,
        extensions: [
          lineNumbers(), history(), indentOnInput(), bracketMatching(),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          javascript({ jsx: true, typescript: true }),
          syntaxHighlighting(colors), theme,
          EditorView.contentAttributes.of({ "aria-label": label, "aria-describedby": describedBy }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) latest.current(update.state.doc.toString());
          }),
        ],
      }),
    });
    view.focus();
    return () => view.destroy();
  }, []);
  return <div ref={host} className="site-playground-editor-body" />;
}
