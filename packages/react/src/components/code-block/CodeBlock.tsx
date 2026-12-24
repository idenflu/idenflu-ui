import * as React from "react";
import { Button } from "../button/Button";
import { CopyIcon } from "../../icons";
import { formatCode } from "./format-code";
import { highlightCode } from "./highlight-code";
import { cva } from "class-variance-authority";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { useLocale } from "../locale/LocaleProvider";
import { codeBlockCopyText } from "../locale/messages";

export type CodeBlockHighlight = "default" | "subtle" | "vivid" | false;
export const CodeBlockHighlightContext = React.createContext<CodeBlockHighlight>("default");

export interface CodeBlockProps extends FocusWithinProps {
  /** 표시할 코드입니다. 복사하면 포맷을 적용한 화면의 텍스트를 그대로 복사합니다. */
  code: string;
  /**
   * 구문 강조와 포맷에 사용할 언어입니다. 대소문자는 구분하지 않으며, 지원하지 않는 언어는
   * 강조 없이 표시합니다.
   */
  language: string;
  /**
   * 머리글에 언어 대신 표시할 파일명입니다. 구문 강조와 포맷은 language를 따릅니다.
   * @defaultValue undefined
   */
  filename?: string;
  /**
   * 구문 강조 색상입니다. subtle은 차분한 색, vivid는 선명한 색이며 false이면 강조하지
   * 않습니다.
   * @defaultValue CodeBlockHighlightContext의 값, 없으면 'default'
   */
  highlight?: CodeBlockHighlight;
  /**
   * pretty이면 유효한 JSON과 XML에 줄바꿈과 들여쓰기를 적용합니다. 다른 언어는 그대로
   * 표시합니다.
   * @defaultValue 'none'
   */
  format?: "none" | "pretty";
  /**
   * pretty 포맷의 들여쓰기 칸 수입니다. 0 이상의 정수가 아니면 2를 사용합니다.
   * @defaultValue 2
   */
  indentSize?: number;
  /**
   * 긴 줄을 영역 너비에 맞춰 줄바꿈합니다. 복사한 코드에는 줄바꿈을 추가하지 않습니다.
   * @defaultValue false
   */
  wrap?: boolean;
  /**
   * 코드를 복사하는 버튼을 표시하고 결과를 보조 기술에 알립니다.
   * @defaultValue false
   */
  copy?: boolean;
  /**
   * 코드 영역의 최대 높이입니다. 숫자는 px이며 넘치면 안에서 스크롤합니다.
   * @defaultValue undefined
   */
  maxHeight?: number | string;
  /**
   * 코드 블록 바깥 요소의 id입니다.
   * @defaultValue undefined
   */
  id?: string;
  /**
   * 바깥 요소에 추가할 클래스입니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 키보드로 스크롤하는 코드 영역의 접근 가능한 이름입니다.
   * @defaultValue 파일명이나 언어 이름에 '코드'를 붙인 문구
   */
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
            data-ids-action="surface"
            variant="ghost"
            color="secondary"
            size="sm"
            aria-label={messages.copy}
            onClick={copyCode}
          >
            <CopyIcon size={16} />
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
