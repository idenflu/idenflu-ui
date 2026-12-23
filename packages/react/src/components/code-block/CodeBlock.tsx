import * as React from "react";
import { Button } from "../button/Button";
import { Icon } from "../icon/Icon";
import { formatCode } from "./format-code";
import { highlightCode } from "./highlight-code";
import { cva } from "class-variance-authority";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { useLocale } from "../locale/LocaleProvider";
import { codeBlockCopyText } from "../locale/messages";

export type CodeBlockHighlight = "default" | "subtle" | "vivid" | false;
export const CodeBlockHighlightContext = React.createContext<CodeBlockHighlight>("default");

export interface CodeBlockProps extends FocusWithinProps {
  code: string;
  language: string;
  /** 머리글에 표시할 파일명입니다. 구문 강조와 포맷은 language를 따릅니다. */
  filename?: string;
  /** Overrides the inherited syntax palette. Set false to render plain text. */
  highlight?: CodeBlockHighlight;
  format?: "none" | "pretty";
  indentSize?: number;
  wrap?: boolean;
  copy?: boolean;
  maxHeight?: number | string;
  /**
   * 코드 블록 바깥 요소의 id입니다.
   * @defaultValue undefined
   */
  id?: string;
  className?: string;
  "aria-label"?: string;
}

const codeBlockClasses = cva("idsCodeBlock-root", {
  variants: {
    highlight: {
      default: "idsCodeBlock-default",
      subtle: "idsCodeBlock-subtle",
      vivid: "idsCodeBlock-vivid",
    },
    wrap: {
      true: "idsCodeBlock-wrap",
    },
  },
});

export const CodeBlock = React.forwardRef<
  HTMLDivElement,
  CodeBlockProps
>(function CodeBlock({
  code,
  language,
  filename,
  highlight,
  format = "none",
  indentSize = 2,
  wrap = false,
  copy = false,
  maxHeight,
  id,
  className,
  "aria-label": ariaLabel,
  onFocus,
  onBlur,
  ...rest
}, ref) {
  const inheritedHighlight = React.useContext(CodeBlockHighlightContext);
  const palette = highlight ?? inheritedHighlight;
  const enabled = palette !== false;
  const normalizedLanguage = language.trim().toLowerCase();
  const isJson = format === "pretty" && normalizedLanguage === "json";
  const isXml = format === "pretty" && normalizedLanguage === "xml";
  const languageLabel =
    normalizedLanguage === "json" || normalizedLanguage === "xml"
      ? normalizedLanguage.toUpperCase()
      : language;
  const label = filename?.trim() || languageLabel;
  const indent =
    Number.isSafeInteger(indentSize) && indentSize >= 0 ? indentSize : 2;
  const json = React.useMemo(
    () => (isJson ? formatCode(code, "json", indent) : code),
    [code, indent, isJson]
  );
  const [xml, setXml] = React.useState<{
    source: string;
    indent: number;
    text: string;
  }>();
  const [copyMessage, setCopyMessage] = React.useState("");
  const copyRequest = React.useRef(0);
  const messages = useLocale().messages.codeBlock;

  // Use the same initial XML text on the server and during hydration.
  React.useEffect(() => {
    if (isXml)
      setXml({ source: code, indent, text: formatCode(code, "xml", indent) });
  }, [code, indent, isXml]);

  const text =
    isXml && xml?.source === code && xml.indent === indent ? xml.text : json;
  const content = React.useMemo(
    () => enabled ? highlightCode(text, normalizedLanguage) : text,
    [enabled, normalizedLanguage, text]
  );

  // Clipboard writes can finish after the user has switched files.
  React.useEffect(() => {
    copyRequest.current++;
    setCopyMessage("");
  }, [label, text, copy]);

  async function copyCode() {
    const request = ++copyRequest.current;
    setCopyMessage("");
    try {
      await navigator.clipboard.writeText(text);
      if (request === copyRequest.current) setCopyMessage(messages.copied);
    } catch {
      if (request === copyRequest.current) setCopyMessage(messages.copyFailed);
    }
  }

  return (
    <div
      {...dataAttributes(rest)}
      ref={ref}
      id={id}
      className={codeBlockClasses({
        highlight: palette || undefined,
        wrap,
        className,
      })}
      {...focusWithin({ onFocus, onBlur })}
    >
      <div className="idsCodeBlock-header">
        <div className="idsCodeBlock-language">
          {label}
          {copy && <div role="status">{copyMessage}</div>}
        </div>
        {copy && (
          <Button
            className="idsCodeBlock-copy"
            variant="ghost"
            color="secondary"
            size="sm"
            aria-label={messages.copy}
            onClick={copyCode}
          >
            <Icon name="copy" size={16} />
            {codeBlockCopyText(messages.copy)}
          </Button>
        )}
      </div>
      <pre
        className="idsCodeBlock-body"
        style={{ maxHeight }}
        role="region"
        aria-label={ariaLabel ?? messages.region(label)}
        tabIndex={0}
      >
        <code>{content}</code>
      </pre>
    </div>
  );
});
