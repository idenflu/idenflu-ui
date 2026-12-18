import * as React from "react";
import { Button } from "../button/Button";
import { Icon } from "../icon/Icon";
import { formatCode } from "./format-code";
import { highlightCode } from "./highlight-code";
import { cva } from "class-variance-authority";
import { useLocale } from "../locale/LocaleProvider";

export type CodeBlockHighlight = "default" | "subtle" | "vivid" | false;
export const CodeBlockHighlightContext = React.createContext<CodeBlockHighlight>("default");

export interface CodeBlockProps {
  code: string;
  language: string;
  /** Overrides the inherited syntax palette. Set false to render plain text. */
  highlight?: CodeBlockHighlight;
  format?: "none" | "pretty";
  indentSize?: number;
  wrap?: boolean;
  copy?: boolean;
  maxHeight?: number | string;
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
  highlight,
  format = "none",
  indentSize = 2,
  wrap = false,
  copy = false,
  maxHeight,
  className,
  "aria-label": ariaLabel,
}, ref) {
  const inheritedHighlight = React.useContext(CodeBlockHighlightContext);
  const palette = highlight ?? inheritedHighlight;
  const enabled = palette !== false;
  const normalizedLanguage = language.trim().toLowerCase();
  const isJson = format === "pretty" && normalizedLanguage === "json";
  const isXml = format === "pretty" && normalizedLanguage === "xml";
  const label =
    normalizedLanguage === "json" || normalizedLanguage === "xml"
      ? normalizedLanguage.toUpperCase()
      : language;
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

  async function copyCode() {
    setCopyMessage("");
    try {
      await navigator.clipboard.writeText(text);
      setCopyMessage(messages.copied);
    } catch {
      setCopyMessage(messages.copyFailed);
    }
  }

  return (
    <div
      ref={ref}
      className={codeBlockClasses({
        highlight: palette || undefined,
        wrap,
        className,
      })}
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
            onClick={copyCode}
          >
            <Icon name="copy" size={16} />
            {messages.copy}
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
