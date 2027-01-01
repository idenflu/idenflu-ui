import * as React from "react";
import { Button, CodeBlock } from "@idenflu/idf-ui-react";
import { CopyIcon } from "@idenflu/idf-ui-react/icons";

/** Short snippets stay visible without an extra action. */
const alwaysVisibleLines = 12;

/**
 * One example: its preview and the code that makes it, in a single frame. All code starts
 * open. Longer examples can be folded and copied without reopening them. The closed code stays in the page, so the
 * browser's find opens it where hidden="until-found" is supported.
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
          <CodeBlock className="site-example-code" code={code} language={language} filename={filename} maxHeight={maxHeight} aria-label={label} />
        </div>
      </div>
    </div>
  );
}
