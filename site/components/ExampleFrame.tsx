import * as React from "react";
import { flushSync } from "react-dom";
import { Button, CodeBlock } from "@idenflu/idf-ui-react";
import { CopyIcon } from "@idenflu/idf-ui-react/icons";

/** Short snippets stay visible without an extra action. */
const alwaysVisibleLines = 12;

type WrapChoice = readonly [wrap: boolean, setWrap: (wrap: boolean) => void];
const ExampleWrapContext = React.createContext<WrapChoice | null>(null);

/** Shares the line wrapping choice between the examples of one document. Give it the key of the document. */
export function ExampleWrapProvider({ children }: { children: React.ReactNode }) {
  const [wrap, setWrap] = React.useState(false);
  const choice = React.useMemo<WrapChoice>(() => [wrap, setWrap], [wrap]);
  return <ExampleWrapContext.Provider value={choice}>{children}</ExampleWrapContext.Provider>;
}

/** Width of the longest line without wrapping. Wrapped code is measured unwrapped, at the same scroll position. */
function lineWidth(pre: HTMLElement) {
  const { scrollTop } = pre;
  const wrapped = getComputedStyle(pre).whiteSpace !== "pre";
  if (wrapped) pre.style.whiteSpace = "pre";
  const width = pre.firstElementChild?.getBoundingClientRect().width ?? 0;
  if (wrapped) {
    pre.style.whiteSpace = "";
    pre.scrollTop = scrollTop;
  }
  return width;
}

/**
 * Whether the code has lines longer than its area, also while they wrap, so wrapping can be
 * turned off again. The longest line only changes with the code and its font size; a new
 * width of the area is compared with it. Folded or hidden code keeps the last answer.
 */
function useLongLines(body: React.RefObject<HTMLDivElement | null>, code: string, open: boolean) {
  const [long, setLong] = React.useState(false);
  React.useLayoutEffect(() => {
    const pre = body.current?.querySelector("pre");
    if (!pre || !open) return;
    let width = 0, size = "";
    const measure = () => {
      if (!pre.clientWidth) return;
      const style = getComputedStyle(pre);
      if (!width || size !== style.fontSize) {
        size = style.fontSize;
        width = lineWidth(pre);
      }
      setLong(width > pre.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd) + 0.5);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(pre);
    return () => observer.disconnect();
  }, [body, code, open]);
  return long;
}

/**
 * One example: its preview and the code that makes it, in a single frame. All code starts
 * open. Longer examples can be folded and copied without reopening them. The closed code stays in the page, so the
 * browser's find opens it where hidden="until-found" is supported. Code with lines longer than its
 * area has a button that wraps them in every example of the document.
 * Without children it frames the code alone.
 */
export function ExampleFrame({
  code,
  language,
  filename,
  label,
  maxHeight,
  layout = "fill",
  heading,
  codeId,
  children,
}: {
  code: string;
  language: string;
  /** Shown in the code bar instead of the language. */
  filename?: string;
  /** Name of the code region. Give each example on a page its own. */
  label?: string;
  maxHeight?: number | string;
  /**
   * fill gives the preview the full width, like a section. center keeps small components at
   * their own size. table removes the padding around an ExampleMatrix.
   */
  layout?: "fill" | "center" | "table";
  /** Shown in the code bar, for code that has an address of its own. */
  heading?: React.ReactNode;
  /** Address of the code. Opening a link to it, or to the heading, opens the code. */
  codeId?: string;
  children?: React.ReactNode;
}) {
  const lines = code.trimEnd().split("\n").length;
  const long = lines > alwaysVisibleLines;
  const [folded, setFolded] = React.useState(false);
  const open = !long || !folded;
  const [message, setMessage] = React.useState("");
  const request = React.useRef(0);
  const body = React.useRef<HTMLDivElement>(null);
  const bodyId = React.useId();
  const ownChoice = React.useState(false);
  const [wrap, setWrap] = React.useContext(ExampleWrapContext) ?? ownChoice;
  const longLines = useLongLines(body, code, open);

  // React writes any hidden value as a plain boolean attribute, so the keyword is set here.
  React.useLayoutEffect(() => {
    if (open) body.current?.removeAttribute("hidden");
    else body.current?.setAttribute("hidden", "until-found");
  }, [open]);
  React.useEffect(() => {
    const element = body.current;
    const show = () => setFolded(false);
    element?.addEventListener("beforematch", show);
    return () => element?.removeEventListener("beforematch", show);
  }, []);
  // A copy can finish after the example shows other code.
  React.useEffect(() => {
    request.current++;
    setMessage("");
  }, [code]);

  // The examples above change height too, so the pressed button keeps its place on the screen.
  const toggleWrap = (event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    const before = button.getBoundingClientRect().top;
    flushSync(() => setWrap(!wrap));
    const moved = button.getBoundingClientRect().top - before;
    if (moved) window.scrollBy({ top: moved, behavior: "instant" });
  };
  const copy = async () => {
    const current = ++request.current;
    setMessage("");
    let result = "코드를 복사했습니다.";
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      result = "코드를 복사하지 못했습니다.";
    }
    if (current === request.current) setMessage(result);
  };

  return (
    <div className="site-example-frame" data-example-frame="">
      {children && <div className="site-example-preview" data-layout={layout}>{children}</div>}
      <div
        id={codeId}
        className="site-example-source"
        data-code-open={open ? "" : undefined}
        onFocus={(event) => {
          if (event.target === event.currentTarget || event.target.matches("[data-document-section]")) setFolded(false);
        }}
      >
        <div className="site-example-bar">
          {heading}
          <span className="site-example-language">{filename ?? language}{long && ` · ${lines}줄`}</span>
          <span className="site-example-message" role="status">{message}</span>
          <span className="site-example-actions">
            {open && longLines && (
              <Button size="sm" variant="ghost" color="secondary" aria-pressed={wrap} aria-controls={bodyId} onClick={toggleWrap}>
                <span><span className="site-example-hidden">코드 </span>줄바꿈</span>
              </Button>
            )}
            {long && (
              <Button size="sm" variant="ghost" color="secondary" aria-expanded={open} aria-controls={bodyId} onClick={() => setFolded(open)}>
                {open ? "코드 접기" : "코드 보기"}
              </Button>
            )}
            <Button size="sm" variant="ghost" color="secondary" onClick={copy}>
              <CopyIcon size={16} />
              <span><span className="site-example-hidden">코드 </span>복사</span>
            </Button>
          </span>
        </div>
        <div ref={body} id={bodyId}>
          <CodeBlock className="site-example-code" code={code} language={language} filename={filename} wrap={wrap} maxHeight={maxHeight} aria-label={label} />
        </div>
      </div>
    </div>
  );
}
