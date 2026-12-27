import * as React from "react";
import { cva } from "class-variance-authority";
import { XIcon } from "../../icons";
import { RequiredMark } from "../../shared/RequiredMark";
import { type FieldClassNames, type LabelPositionProps } from "../../shared/field-types";
import { hasFieldError } from "../../shared/field-error";
import { dataAttributes, focusWithin, type FocusWithinProps } from "../../shared/forwarded-props";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useFormReset } from "../../shared/use-form-reset";
import { Button } from "../button/Button";
import { IconButton } from "../icon-button/IconButton";
import { useLocale } from "../locale/LocaleProvider";
import { Spinner } from "../spinner/Spinner";
import { EditorController } from "./controller";
import { useGroupMessages } from "../locale/locale-context";
import { enMessages, koMessages } from "../locale/rich-text-editor-messages";
import { isRichTextEmpty, normalizeDocument, type RichTextDocument } from "./model";
import { chunkBlocks, chunkTree, toReact } from "./render";
import { RichTextToolbar, type OpenTool } from "./RichTextToolbar";
import { useImageUploads, type RichTextImageUpload } from "./use-image-uploads";

export { isRichTextEmpty, richTextToText } from "./model";
export { richTextToHtml } from "./render";
export { richTextFromHtml } from "./parse";
export type {
  RichTextBlock,
  RichTextContent,
  RichTextDocument,
  RichTextHeading,
  RichTextHeadingLevel,
  RichTextImage,
  RichTextListItem,
  RichTextParagraph,
  RichTextQuote,
  RichTextSpan,
  RichTextTable,
} from "./model";
export type { RichTextImageSource, RichTextImageUpload } from "./use-image-uploads";

export interface RichTextEditorClassNames extends FieldClassNames {
  /** 글을 쓰는 본문 영역입니다. */
  input?: string;
  /** 본문 위의 서식 도구 모음입니다. 읽기 전용에서는 표시하지 않습니다. */
  toolbar?: string;
}

export interface RichTextEditorProps extends FocusWithinProps, LabelPositionProps {
  /** 편집기의 이름입니다. 문자열이나 React 노드를 전달합니다. */
  label: React.ReactNode;
  /**
   * 화면에서 라벨을 숨기고 접근 가능한 이름은 유지합니다.
   * @defaultValue false
   */
  hideLabel?: boolean;
  /**
   * 앱이 관리하는 문서입니다. onValueChange로 받은 값을 반영해야 화면에 남습니다. 지원하지 않는
   * 블록과 안전하지 않은 주소는 표시하기 전에 버립니다. 다른 문서로 바꾸면 실행 취소 기록을 비우고
   * 올리던 이미지를 취소합니다.
   * @defaultValue undefined
   */
  value?: RichTextDocument;
  /**
   * value를 생략했을 때의 처음 문서입니다. 폼을 초기화하면 이 문서로 돌아갑니다.
   * @defaultValue 빈 문서
   */
  defaultValue?: RichTextDocument;
  /**
   * 내용이 바뀌면 새 문서를 전달합니다. 한글을 조합하는 동안에도 호출합니다.
   * @defaultValue undefined
   */
  onValueChange?: (value: RichTextDocument) => void;
  /**
   * 이미지를 서버에 올리고 주소를 돌려주는 함수입니다. 취소하면 signal이 중단됩니다. 생략하면
   * 이미지를 base64로 문서에 직접 넣습니다.
   * @defaultValue undefined
   */
  onImageUpload?: RichTextImageUpload;
  /**
   * 이미지를 올리기 시작하면 true, 모두 끝나거나 취소되면 false를 전달합니다. 폼 제출은 그동안
   * 자동으로 막으므로, 폼 없이 저장할 때 사용합니다.
   * @defaultValue undefined
   */
  onUploadingChange?: (uploading: boolean) => void;
  /**
   * 이미지 첨부, 붙여넣기, 끌어다 놓기를 허용합니다. 이미 문서에 있는 이미지는 유지합니다.
   * @defaultValue true
   */
  allowImages?: boolean;
  /**
   * 첨부하거나 붙여넣을 이미지 하나의 최대 바이트 수입니다. 붙여넣은 HTML의 base64 이미지에도
   * 적용하고, 문서에 이미 있는 이미지는 유지합니다.
   * @defaultValue 5242880 (5MB)
   */
  maxImageBytes?: number;
  /**
   * 본문이 비어 있을 때 표시하는 안내입니다. 라벨을 대신하지 않습니다.
   * @defaultValue undefined
   */
  placeholder?: string;
  /**
   * 본문 영역의 최소 높이를 본문 글자 줄 수로 정합니다.
   * @defaultValue 8, 읽기 전용이면 1
   */
  rows?: number;
  /**
   * 본문 영역이 늘어날 최대 줄 수입니다. 넘는 내용은 본문 안에서 스크롤합니다. 생략하면
   * 내용만큼 늘어납니다.
   * @defaultValue undefined
   */
  maxRows?: number;
  /**
   * FormData에 넣을 이름입니다. 문서를 JSON 문자열로 제출하고, 내용이 없으면 빈 문자열을
   * 제출합니다.
   * @defaultValue undefined
   */
  name?: string;
  /**
   * 본문 요소의 id이며 라벨과 설명을 연결하는 기준입니다.
   * @defaultValue 자동 생성
   */
  id?: string;
  /**
   * 빈 내용의 제출을 막고 라벨 옆에 필수 표시를 추가합니다. 공백만 있어도 빈 내용입니다.
   * @defaultValue false
   */
  required?: boolean;
  /**
   * 필수 라벨 옆에 표시할 내용입니다. LocaleProvider의 requiredMark보다 우선하며 false나 null은
   * 표시를 숨깁니다. 필수 검증에는 영향을 주지 않습니다.
   * @defaultValue LocaleProvider의 requiredMark, 없으면 현재 언어의 필수 문구
   */
  requiredMark?: React.ReactNode;
  /**
   * 도구 모음을 숨기고 내용만 표시합니다. 포커스하고 복사하고 링크를 열 수 있으며 폼에
   * 제출합니다.
   * @defaultValue false
   */
  readOnly?: boolean;
  /**
   * 편집을 막고 FormData에서 제외합니다.
   * @defaultValue false
   */
  disabled?: boolean;
  /**
   * 편집기 아래에 표시하고 설명으로 연결하는 도움말입니다.
   * @defaultValue undefined
   */
  helperText?: React.ReactNode;
  /**
   * 편집기 아래에 표시하는 외부 오류입니다. undefined, null, 불리언 값과 빈 문자열은 오류가
   * 없는 것으로 봅니다.
   * @defaultValue undefined
   */
  error?: React.ReactNode;
  /**
   * 라벨, 편집기, 문구를 감싼 바깥 요소에 클래스를 추가합니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 내부 요소에 클래스를 추가합니다. label, toolbar, input, helperText, error 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: RichTextEditorClassNames;
  /**
   * 외부 설명의 id입니다. 내부 도움말과 오류에 이어서 연결합니다.
   * @defaultValue undefined
   */
  "aria-describedby"?: string;
}

const rootClasses = cva("idsControl idsField-root idsRichTextEditor-root", {
  variants: {
    labelPosition: { top: null, left: "idsField-horizontal" },
    hideLabel: { true: "idsField-labelHidden", false: null },
  },
});
/** Whether an area without anything to focus scrolls, so that the keyboard needs a stop on it. */
function useScrolls(ref: React.RefObject<HTMLElement | null>, active: boolean) {
  const [scrolls, setScrolls] = React.useState(false);
  useClientLayoutEffect(() => {
    const area = ref.current;
    if (!active || !area) return setScrolls(false);
    const measure = () =>
      setScrolls(area.scrollWidth > area.clientWidth || area.scrollHeight > area.clientHeight);
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(area);
    // Images grow the text without resizing an area that has reached maxRows.
    area.addEventListener("load", measure, true);
    return () => {
      observer?.disconnect();
      area.removeEventListener("load", measure, true);
    };
  });
  return scrolls;
}
const extra = (name: string | undefined) => (name ? ` ${name}` : "");

/** ref는 글을 쓰는 본문 요소입니다. */
export const RichTextEditor = React.forwardRef<HTMLDivElement, RichTextEditorProps>(
  function RichTextEditor(
    {
      label,
      hideLabel = false,
      labelPosition = "top",
      value,
      defaultValue,
      onValueChange,
      onImageUpload,
      onUploadingChange,
      allowImages = true,
      maxImageBytes = 5 * 1024 * 1024,
      placeholder,
      rows,
      maxRows,
      name,
      id: providedId,
      required = false,
      requiredMark,
      readOnly = false,
      disabled = false,
      helperText,
      error,
      className,
      classNames,
      onFocus,
      onBlur,
      "aria-describedby": describedBy,
      ...props
    },
    ref
  ) {
    const { locale } = useLocale();
    const text = useGroupMessages("richTextEditor", koMessages, enMessages);
    const generated = React.useId();
    const id = providedId ?? generated;
    const [, update] = React.useReducer((count: number) => count + 1, 0);
    const [initial] = React.useState(() => normalizeDocument(value ?? defaultValue));
    const [controller] = React.useState(() => new EditorController(initial, update));
    const root = React.useRef<HTMLDivElement>(null);
    const content = React.useRef<HTMLDivElement>(null);
    const native = React.useRef<HTMLTextAreaElement>(null);
    const toolbar = React.useRef<HTMLDivElement>(null);
    const [open, setOpen] = React.useState<OpenTool>(null);
    const [attempted, setAttempted] = React.useState(false);
    React.useImperativeHandle(ref, () => content.current!, []);
    const editable = !readOnly && !disabled;

    const uploads = useImageUploads(controller, {
      upload: onImageUpload,
      maxBytes: maxImageBytes,
      locale,
      text,
    });
    const uploading = uploads.pending > 0;
    const reportedUploading = React.useRef(false);
    React.useEffect(() => {
      native.current?.setCustomValidity(uploading ? text.uploadPending : "");
      if (reportedUploading.current === uploading) return;
      reportedUploading.current = uploading;
      onUploadingChange?.(uploading);
    }, [uploading, text]);
    const { cancel } = uploads;
    React.useEffect(() => {
      if (!editable) cancel();
    }, [editable, cancel]);

    controller.options = {
      // A disabled fieldset around the editor reaches the native control only.
      editable: () => editable && !native.current?.matches(":disabled"),
      disabled,
      allowImages,
      maxImageBytes,
      uploadsImages: !!onImageUpload,
      onChange: (next) => onValueChange?.(next),
      onFiles: uploads.add,
      onImagesDropped: () => uploads.report(text.imagesDropped),
      onImageTooLarge: uploads.tooLarge,
      onReplace: cancel,
      onLink: () => setOpen("link"),
      onToolbar: () =>
        toolbar.current?.querySelector<HTMLElement>('[data-ids-rich-text-tool][tabindex="0"]')?.focus(),
    };
    // The controller owns the nodes below the content element after this first render.
    const [firstNodes] = React.useState(() =>
      toReact(chunkBlocks(initial.blocks).flatMap((chunk) => chunkTree(chunk, disabled ? "disabled" : "editor")))
    );
    useClientLayoutEffect(() => controller.attach(content.current!), [controller]);
    // Links lose their address while the editor is disabled.
    useClientLayoutEffect(() => controller.paint(), [controller, disabled]);
    useClientLayoutEffect(() => {
      if (value !== undefined) controller.receive(value);
    });
    useFormReset(root, () => {
      setAttempted(false);
      cancel();
      if (value !== undefined) return;
      controller.load(normalizeDocument(defaultValue));
      update();
    });

    const scrolls = useScrolls(content, disabled);

    const { doc } = controller;
    const empty = isRichTextEmpty(doc);
    const serialized = React.useMemo(() => (name && !empty ? JSON.stringify(doc) : ""), [name, empty, doc]);
    const missing = attempted && required && editable && empty;
    const externalError = hasFieldError(error);
    const message = externalError ? error : missing ? text.required : null;
    const invalid = message !== null;
    const described =
      [
        describedBy,
        helperText != null && `${id}-help`,
        invalid && `${id}-error`,
        editable && `${id}-hint`,
      ]
        .filter(Boolean)
        .join(" ") || undefined;
    const labelLeft = labelPosition === "left" && !hideLabel;

    return (
      <div
        ref={root}
        className={rootClasses({ labelPosition: labelLeft ? "left" : "top", hideLabel, className })}
        data-size="md"
        {...focusWithin({ onFocus, onBlur })}
      >
        <span
          id={`${id}-label`}
          className={`idsField-label${extra(classNames?.label)}`}
          onClick={() => !disabled && controller.focus()}
        >
          {label}
          {required && !hideLabel && <RequiredMark mark={requiredMark} />}
        </span>
        <div
          className="idsRichTextEditor-frame"
          data-disabled={disabled || undefined}
          data-readonly={(readOnly && !disabled) || undefined}
          data-invalid={invalid || undefined}
        >
          {!readOnly && (
            <RichTextToolbar
              toolbarRef={toolbar}
              controller={controller}
              text={text}
              controls={id}
              className={classNames?.toolbar}
              disabled={disabled}
              allowImages={allowImages}
              open={open}
              onOpenChange={setOpen}
              onFiles={uploads.add}
            />
          )}
          <div
            {...dataAttributes(props)}
            ref={content}
            id={id}
            // A read-only text is a region to read, not a text box: headings and links stay reachable.
            role={readOnly ? "group" : "textbox"}
            aria-multiline={readOnly ? undefined : true}
            aria-labelledby={`${id}-label`}
            aria-describedby={described}
            aria-required={(required && !readOnly) || undefined}
            aria-invalid={(invalid && !readOnly) || undefined}
            aria-disabled={disabled || undefined}
            aria-placeholder={readOnly ? undefined : placeholder}
            data-placeholder={placeholder}
            contentEditable={editable}
            suppressContentEditableWarning
            onClick={(event) => {
              // A disabled editor shows its links without following them.
              if (disabled) event.preventDefault();
            }}
            tabIndex={disabled && !scrolls ? undefined : 0}
            className={`idsRichTextEditor-content${extra(classNames?.input)}`}
            style={
              {
                "--_ids-rich-text-editor-rows": rows ?? (readOnly ? 1 : 8),
                "--_ids-rich-text-editor-max-rows": maxRows,
              } as React.CSSProperties
            }
          >
            {firstNodes}
          </div>
          {/* A text area lays out its whole value, which takes seconds for an embedded image. It only
              carries validation, and the empty value; a hidden input submits everything else. */}
          <textarea
            ref={native}
            className="idsRichTextEditor-native"
            name={empty ? name : undefined}
            value={empty ? "" : "1"}
            required={required && !readOnly}
            disabled={disabled}
            tabIndex={-1}
            aria-hidden="true"
            autoComplete="off"
            onChange={() => {}}
            onFocus={() => controller.focus()}
            onInvalid={() => setAttempted(true)}
          />
          {name && !empty && <input type="hidden" name={name} value={serialized} disabled={disabled} />}
          {(uploading || uploads.problems.length > 0) && (
            <div className="idsRichTextEditor-status">
              {uploading && (
                <div className="idsRichTextEditor-notice">
                  <Spinner size="sm" aria-hidden="true" />
                  <span role="status">{text.uploading(uploads.pending)}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    color="secondary"
                    onClick={() => {
                      cancel();
                      controller.focus();
                    }}
                  >
                    {text.uploadCancel}
                  </Button>
                </div>
              )}
              {uploads.problems.map((problem) => (
                <div key={problem.id} className="idsRichTextEditor-notice">
                  <span role="alert" className="idsRichTextEditor-problem">
                    {problem.message}
                  </span>
                  {problem.retry && (
                    <Button
                      size="sm"
                      variant="outline"
                      color="secondary"
                      onClick={() => {
                        uploads.dismiss(problem.id);
                        problem.retry?.();
                        controller.focus();
                      }}
                    >
                      {text.uploadRetry}
                    </Button>
                  )}
                  <IconButton
                    size="sm"
                    label={text.dismiss}
                    onClick={() => {
                      uploads.dismiss(problem.id);
                      controller.focus();
                    }}
                  >
                    <XIcon />
                  </IconButton>
                </div>
              ))}
            </div>
          )}
        </div>
        {editable && (
          <span id={`${id}-hint`} hidden>
            {text.toolbarHint}
          </span>
        )}
        {helperText != null && (
          <p id={`${id}-help`} className={`idsField-helper${extra(classNames?.helperText)}`}>
            {helperText}
          </p>
        )}
        {invalid && (
          <p
            id={`${id}-error`}
            className={`idsField-helper idsField-error${extra(classNames?.error)}`}
            role={externalError ? undefined : "alert"}
          >
            {message}
          </p>
        )}
      </div>
    );
  }
);
