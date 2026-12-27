import { buttonClasses } from "../button/button-styles";
import * as React from "react";
import { cva } from "class-variance-authority";
import { XIcon } from "../../icons";
import { RequiredMark } from "../../shared/RequiredMark";
import { type FieldClassNames } from "../../shared/field-types";
import { hasFieldError } from "../../shared/field-error";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { useControlFormReset } from "../../shared/use-control-form-reset";
import { Divider } from "../divider/Divider";
import { IconButton } from "../icon-button/IconButton";
import { useLocale } from "../locale/LocaleProvider";

/** 서버에 저장된 첨부 한 건입니다. 새로 고른 File과 달리 앱이 저장과 삭제를 처리합니다. */
export interface FileUploadAttachment {
  /** 첨부를 구분하는 안정적인 식별자입니다. 파일명이 같은 첨부도 서로 달라야 합니다. */
  id: string;
  /** 화면에 표시하는 파일명입니다. */
  name: string;
  /**
   * 바이트 수입니다. 생략하면 ‘크기 알 수 없음’으로 표시하고 합계 용량에서 제외합니다.
   * @defaultValue undefined
   */
  size?: number;
  /**
   * 저장한 날짜나 올린 사람처럼 파일명 아래에 덧붙이는 정보입니다. 이름이 같은 첨부를
   * 구분할 때 씁니다.
   * @defaultValue undefined
   */
  description?: React.ReactNode;
  /**
   * false면 삭제 버튼을 표시하지 않습니다.
   * @defaultValue true
   */
  removable?: boolean;
}

export interface FileUploadProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "onChange"
  > {
  /**
   * 파일 입력의 이름입니다. 문자열이나 React 노드를 전달합니다.
   * @defaultValue 현재 언어의 fileUpload.label 문구
   */
  label?: React.ReactNode;
  /**
   * 파일을 고르는 버튼의 문구입니다. 생략하면 append로 기존 파일에 더할 때 ‘파일 추가’로
   * 바뀝니다.
   * @defaultValue 현재 언어의 파일 선택 문구
   */
  triggerLabel?: React.ReactNode;
  /**
   * 화면에서 라벨을 숨기고 접근 가능한 이름은 유지합니다.
   * @defaultValue false
   */
  hideLabel?: boolean;
  /**
   * 필수 라벨 옆에 표시할 내용입니다. LocaleProvider의 requiredMark보다 우선하며
   * false나 null은 표시를 숨깁니다. 필수 검증에는 영향을 주지 않습니다.
   * @defaultValue LocaleProvider의 requiredMark, 없으면 현재 언어의 필수 문구
   */
  requiredMark?: React.ReactNode;
  /**
   * 라벨을 입력 위(top) 또는 왼쪽(left)에 둡니다. 화면 너비가 600px 이하이거나
   * hideLabel을 지정하면 위쪽 배치를 사용합니다.
   * @defaultValue 'top'
   */
  labelPosition?: "top" | "left";
  /**
   * 입력 아래에 표시하고 설명으로 연결하는 도움말입니다.
   * @defaultValue undefined
   */
  helperText?: React.ReactNode;
  /**
   * 입력 아래에 표시하는 외부 오류입니다. 파일 검증 오류가 있으면 그 오류를 먼저 표시합니다.
   * @defaultValue undefined
   */
  error?: React.ReactNode;
  /**
   * 라벨, 파일 선택 영역, 문구를 감싼 바깥 요소에 클래스를 추가합니다. 파일 입력에는
   * classNames.input을 사용합니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 내부 요소에 클래스를 추가합니다. label, input, helperText, error 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: FieldClassNames;
  /**
   * 외부 상태로 관리하는 파일입니다. 목록과 제출값이 이 배열을 따르므로 onFilesChange로 받은
   * 값을 반영하고, 업로드를 마치면 []를 전달해 비웁니다.
   * @defaultValue undefined
   */
  files?: readonly File[];
  /**
   * 서버에 저장된 첨부입니다. 새 파일 앞에 같은 목록으로 표시하고 개수와 합계 용량에
   * 포함합니다. files, input.files, FormData와 onFilesChange에는 넣지 않습니다. 첨부가 하나라도
   * 있으면 required를 채운 것으로 보고 파일 입력의 필수 검사를 끕니다.
   * @defaultValue undefined
   */
  attachments?: readonly FileUploadAttachment[];
  /**
   * 저장된 첨부의 삭제 버튼을 누르면 그 첨부를 전달합니다. 목록은 바꾸지 않으므로 앱이
   * attachments를 갱신합니다. 생략하면 첨부를 삭제할 수 없습니다. 뺀 첨부를 다시 전달했을 때
   * 포커스가 파일 입력에 남아 있으면 그 삭제 버튼으로 옮깁니다.
   * @defaultValue undefined
   */
  onAttachmentRemove?: (attachment: FileUploadAttachment) => void;
  /**
   * 파일을 고르거나 제거하면 현재 파일 전체를 전달합니다. append에서는 누적한 목록이며,
   * 목록이 그대로면 호출하지 않습니다.
   * @defaultValue undefined
   */
  onFilesChange?: (files: File[]) => void;
  /**
   * 유형, 크기, 개수 검증에 걸리면 첫 번째 이유의 문구를 한 번 전달합니다.
   * @defaultValue undefined
   */
  onInvalidFiles?: (message: string) => void;
  /**
   * 파일 하나에 허용하는 최대 바이트 수입니다. 합계는 maxTotalSizeBytes로 제한합니다.
   * @defaultValue undefined
   */
  maxSizeBytes?: number;
  /**
   * 목록에 둘 수 있는 최대 파일 수입니다. 넘으면 새로 고른 파일을 모두 거부하고, 기존 파일은
   * invalidFileBehavior에 따라 처리합니다. append에서는 중복을 뺀 뒤 기존 파일과 합쳐
   * 셉니다. 버튼 아래에 ‘2/3개’처럼 사용량을 표시합니다. 생략하면 제한하지 않습니다.
   * @defaultValue undefined
   */
  maxFiles?: number;
  /**
   * 모든 파일을 합친 최대 바이트 수입니다. accept, maxSizeBytes, maxFiles 다음에 같은
   * 방식으로 검사합니다. 사용량은 1KB를 1,024바이트로 계산해 ‘18.5 MB/20 MB’처럼
   * 표시합니다. 생략하면 제한하지 않습니다.
   * @defaultValue undefined
   */
  maxTotalSizeBytes?: number;
  /**
   * 새로 고르거나 끌어다 놓은 파일을 바꾸지 않고 기존 목록 뒤에 더합니다. 이름, 크기, 수정
   * 시각이 모두 같은 파일은 건너뛰고 더할 파일만 검증합니다. multiple과 함께 사용합니다.
   * @defaultValue false
   */
  append?: boolean;
  /**
   * 검증에 걸린 파일이 있을 때의 처리입니다. clear는 목록을 비우고 오류 상태로 표시합니다.
   * keep은 새로 고른 파일만 모두 거부하고 이전 파일을 유지합니다.
   * @defaultValue 'clear'
   */
  invalidFileBehavior?: "clear" | "keep";
}

const rootClasses = cva("idsField-root idsFileUpload-root", {
  variants: {
    labelPosition: {
      top: null,
      left: "idsField-horizontal idsControl",
    },
    hideLabel: { true: "idsField-labelHidden", false: null },
  },
});

const sameFiles = (current: ArrayLike<File> | null, next: readonly File[]) =>
  (current?.length ?? 0) === next.length &&
  next.every((file, index) => current?.[index] === file);

// Picking the same file again yields a new File object, so identity cannot detect it.
const fileKey = (file: File) => `${file.name}\0${file.size}\0${file.lastModified}`;

function formatFileSize(bytes: number, locale: string) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let unit = 0;
  // Promote values that would otherwise round to 1,024 in the smaller unit.
  while (unit < units.length - 1 && Math.round(bytes * 10) / 10 >= 1024) {
    bytes /= 1024;
    unit += 1;
  }
  return `${bytes.toLocaleString(locale, { maximumFractionDigits: 1 })} ${units[unit]}`;
}

const totalSize = (files: readonly File[]) =>
  files.reduce((sum, file) => sum + file.size, 0);

const knownSize = (size: number | undefined): size is number =>
  size != null && Number.isFinite(size) && size >= 0;

const noAttachments: readonly FileUploadAttachment[] = [];

/** Adds files after the current ones, skipping any that are already listed. */
function appendFiles(current: readonly File[], added: readonly File[]) {
  const seen = new Set(current.map(fileKey));
  const next = [...current];
  for (const file of added) {
    const key = fileKey(file);
    if (seen.has(key)) continue;
    seen.add(key);
    next.push(file);
  }
  return next;
}

/** Returns false when the browser cannot assign files programmatically. */
function setInputFiles(input: HTMLInputElement, files: readonly File[]) {
  if (sameFiles(input.files, files)) return true;
  if (files.length === 0) {
    input.value = "";
    return true;
  }
  try {
    const transfer = new DataTransfer();
    files.forEach((file) => transfer.items.add(file));
    input.files = transfer.files;
    return true;
  } catch {
    return false;
  }
}

export const FileUpload = React.forwardRef<
  HTMLInputElement,
  FileUploadProps
>(function FileUpload({
  label: labelProp,
  triggerLabel: triggerLabelProp,
  hideLabel = false,
  labelPosition = "top",
  helperText,
  error,
  files: controlledFiles,
  onFilesChange,
  onInvalidFiles,
  maxSizeBytes,
  maxFiles,
  maxTotalSizeBytes,
  append = false,
  invalidFileBehavior = "clear",
  attachments,
  onAttachmentRemove,
  disabled,
  required,
  requiredMark,
  id: providedId,
  className,
  classNames,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  onClick,
  ...props
}, ref) {
  const { locale, messages } = useLocale();
  const text = messages.fileUpload;
  const label = labelProp ?? text.label;
  const appending = append && !!props.multiple;
  const generatedId = React.useId();
  const id = providedId || generatedId;
  const input = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => input.current!, []);
  const [dragging, setDragging] = React.useState(false);
  const showDragHint = dragging && !disabled;
  // Always a new array, so a controlled owner that ignores a change still re-syncs the input.
  const [internalFiles, setInternalFiles] = React.useState<readonly File[]>([]);
  const controlled = controlledFiles !== undefined;
  const files = controlledFiles ?? internalFiles;
  // Passing the prop, even empty, marks each row as saved or new.
  const managed = attachments !== undefined;
  const saved = attachments ?? noAttachments;
  const listed = saved.length + files.length;
  const savedBytes = saved.reduce(
    (sum, item) => (knownSize(item.size) ? sum + item.size : sum),
    0
  );
  const unknownSizes = saved.filter((item) => !knownSize(item.size)).length;
  // Compared by value: apps often build the array again on every render.
  const savedKey = saved.length ? JSON.stringify(saved.map(({ id, size }) => [id, size])) : "";
  /** The count or total size limit the saved attachments and `next` break together. */
  const limitError = (next: readonly File[]) =>
    maxFiles != null && saved.length + next.length > maxFiles
      ? text.tooManyFiles(maxFiles)
      : maxTotalSizeBytes != null &&
        savedBytes + totalSize(next) > maxTotalSizeBytes
      ? text.totalTooLarge(formatFileSize(maxTotalSizeBytes, locale))
      : "";
  // The trigger tells whether the next pick adds to the listed files or replaces them.
  const adding = appending && listed > 0;
  const triggerLabel = triggerLabelProp ?? (adding ? text.addFiles : text.trigger);
  // Usage follows the listed files, so removal, replacement and reset update it.
  const usage = [
    maxFiles != null && text.countUsage(listed, maxFiles),
    maxTotalSizeBytes != null &&
      text.sizeUsage(
        formatFileSize(savedBytes + totalSize(files), locale),
        formatFileSize(maxTotalSizeBytes, locale)
      ),
    maxTotalSizeBytes != null &&
      unknownSizes > 0 &&
      text.unknownSizes(unknownSizes),
  ]
    .filter(Boolean)
    .join(" · ");
  // A message describes the files it was raised for. When a controlled owner
  // replaces them (for example [] after an upload), the message and validity go.
  // keep: the rejected selection never became the value, so the field stays valid.
  const [storedValidation, setValidation] = React.useState<{
    message: string;
    keep: boolean;
    files: readonly File[];
    savedKey: string;
  } | null>(null);
  const validation =
    storedValidation &&
    storedValidation.savedKey === savedKey &&
    sameFiles(storedValidation.files, files)
      ? storedValidation
      : null;
  // A restored attachment can push files picked earlier over a limit.
  const overLimit = managed && files.length > 0 ? limitError(files) : "";
  const overLimitApplied = React.useRef(false);
  const message = overLimit || validation?.message || error;
  const hasError = hasFieldError(message);
  const invalid =
    !!overLimit || (!!validation && !validation.keep) || hasFieldError(error);
  const helperId = `${id}-help`;
  const errorId = `${id}-error`;
  const triggerId = `${id}-trigger`;
  const usageId = `${id}-usage`;
  // The visible trigger text is hidden from the accessibility tree, so the add mode
  // reaches screen readers through the description, followed by the usage.
  const described =
    [
      describedBy,
      adding && triggerId,
      usage && usageId,
      hasError ? errorId : helperText != null && helperId,
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  const effectiveLabelPosition = hideLabel ? "top" : labelPosition;
  const commit = (next: File[]) => {
    setInternalFiles(next);
    onFilesChange?.(next);
  };
  // A browser reports no change when the same paths are picked again, even after the
  // files were edited. The input is emptied while its dialog is open and gets the listed
  // files back if nothing is picked.
  const picking = React.useRef(false);
  const listedFiles = React.useRef(files);
  listedFiles.current = files;
  React.useEffect(() => {
    const element = input.current;
    if (!element) return;
    const cancel = () => {
      picking.current = false;
      setInputFiles(element, listedFiles.current);
    };
    element.addEventListener("cancel", cancel);
    return () => element.removeEventListener("cancel", cancel);
  }, []);
  // The submitted input.files, the list and the callbacks describe one selection.
  React.useEffect(() => {
    if (!input.current) return;
    if (!picking.current) setInputFiles(input.current, files);
    if (storedValidation && !validation) {
      input.current.setCustomValidity("");
      setValidation(null);
    }
    // Only undoes what it set, so an app's own setCustomValidity stays.
    if (overLimit) input.current.setCustomValidity(overLimit);
    else if (overLimitApplied.current)
      input.current.setCustomValidity(
        validation && !validation.keep ? validation.message : ""
      );
    overLimitApplied.current = !!overLimit;
  });
  const list = React.useRef<HTMLUListElement>(null);
  const requestedRemoval = React.useRef<string | null>(null);
  const removedAttachment = React.useRef<string | null>(null);
  useClientLayoutEffect(() => {
    const element = input.current;
    if (!element) return;
    const has = (id: string) => saved.some((item) => item.id === id);
    const requested = requestedRemoval.current;
    if (requested != null && !has(requested)) {
      requestedRemoval.current = null;
      removedAttachment.current = requested;
      // The pressed button left with its row. A dialog that confirmed it still holds focus.
      const { activeElement, body } = element.ownerDocument;
      if (!activeElement || activeElement === body) element.focus();
      return;
    }
    const restored = removedAttachment.current;
    if (restored == null || !has(restored)) return;
    removedAttachment.current = null;
    if (element.ownerDocument.activeElement !== element) return;
    // Saved rows come first, in the order of attachments.
    list.current?.children[saved.findIndex((item) => item.id === restored)]
      ?.querySelector("button")
      ?.focus();
  });
  useControlFormReset(input, () => {
    picking.current = false;
    input.current?.setCustomValidity("");
    setValidation(null);
    setInternalFiles([]);
    // Uncontrolled resets stay silent as before; a controlled owner must clear its files.
    if (controlled && files.length) onFilesChange?.([]);
  });
  /** Validates the picked or dropped files; in append mode they join the listed files. */
  const validate = (selection: File[], reopened = false) => {
    const accept = (props.accept || "")
      .split(",")
      .map((token) => token.trim().toLowerCase())
      .filter(Boolean);
    const matches = (file: File) =>
      !accept.length ||
      accept.some((token) =>
        token.startsWith(".")
          ? file.name.toLowerCase().endsWith(token)
          : token.endsWith("/*")
          ? file.type.toLowerCase().startsWith(token.slice(0, -1))
          : file.type.toLowerCase() === token
      );
    const element = input.current;
    // Older browsers report a cancelled dialog as an empty pick. There is nothing
    // to add, so the files, the notice and the validity stay as they were.
    if (appending && !selection.length) {
      if (element) setInputFiles(element, files);
      return;
    }
    // Emptying the input lets an unchanged pick through, which changes nothing.
    const repeated =
      !appending &&
      selection.length === files.length &&
      selection.every((file, index) => fileKey(file) === fileKey(files[index]));
    // Replacing checks the new files alone; append checks them with the listed files.
    const next = appending ? appendFiles(files, selection) : selection;
    // Picking only listed files adds nothing, so no change is reported and no
    // limit can newly be exceeded.
    const changed = appending ? next.length > files.length : !(reopened && repeated);
    const message = selection.some((file) => !matches(file))
      ? text.unsupportedType
      : maxSizeBytes != null &&
        selection.some((file) => file.size > maxSizeBytes)
      ? text.tooLarge
      : changed
      ? limitError(next)
      : "";
    if (!message) {
      setValidation(null);
      element?.setCustomValidity("");
      // A dialog pick replaced input.files with only the new files.
      if (element) setInputFiles(element, next);
      if (changed) commit(next);
      return;
    }
    // Over a limit, the whole pick is rejected like an invalid file; no part of it is added.
    // Dialog selections already replaced input.files; restore the previous files.
    if (
      invalidFileBehavior === "keep" &&
      (!element || setInputFiles(element, files))
    ) {
      element?.setCustomValidity("");
      setValidation({
        message: listed ? text.keepExisting(message, listed) : message,
        keep: true,
        files,
        savedKey,
      });
      onInvalidFiles?.(message);
      return;
    }
    setValidation({ message, keep: false, files: [], savedKey });
    element?.setCustomValidity(message);
    if (element) element.value = "";
    setInternalFiles([]);
    onInvalidFiles?.(message);
    onFilesChange?.([]);
  };
  // A disabled fieldset locks the input without setting the disabled prop.
  const locked = () => !input.current || input.current.matches(":disabled");
  const removeFile = (index: number) => {
    const element = input.current;
    if (!element || locked()) return;
    picking.current = false;
    const next = files.filter((_, fileIndex) => fileIndex !== index);
    setInputFiles(element, next);
    element.setCustomValidity("");
    element.focus();
    setValidation(null);
    commit(next);
  };

  const sizeText = (size: number | undefined) =>
    knownSize(size) ? formatFileSize(size, locale) : text.unknownSize;
  const fileInfo = (name: string, metaId: string, meta: React.ReactNode) => (
    <span className="idsFileUpload-fileInfo">
      <strong className="idsFileUpload-fileName">{name}</strong>
      <span className="idsFileUpload-fileMeta" id={metaId}>
        {meta}
      </span>
    </span>
  );

  return (
    <div
      className={rootClasses({
        labelPosition: effectiveLabelPosition,
        hideLabel,
        className,
      })}
      data-size={effectiveLabelPosition === "left" ? "md" : undefined}
    >
      <label
        className={`idsField-label${
          classNames?.label ? ` ${classNames.label}` : ""
        }`}
        htmlFor={id}
      >
        {label}
        {required && !hideLabel && <RequiredMark mark={requiredMark} />}
      </label>
      <div className="idsField-body">
        <div
          className="idsFileUpload-dropzone"
          data-dragging={showDragHint ? true : undefined}
          onDragOver={(event) => {
            if (!locked() && event.dataTransfer.types.includes("Files")) {
              event.preventDefault();
              setDragging(true);
            }
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node))
              setDragging(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (locked()) return;
            picking.current = false;
            const dropped = Array.from(event.dataTransfer.files);
            if (dropped.length === 0) return;
            validate(props.multiple ? dropped : dropped.slice(0, 1));
          }}
        >
          <div className="idsFileUpload-picker">
            <span
              className={buttonClasses({ variant: "outline", color: "primary", className: "idsFileUpload-trigger" })}
              data-size="md"
            >
              <span id={triggerId} aria-hidden="true">
                {triggerLabel}
              </span>
              <input
                {...props}
                ref={input}
                id={id}
                type="file"
                required={required && saved.length === 0}
                disabled={disabled}
                className={`idsFileUpload-input${
                  classNames?.input ? ` ${classNames.input}` : ""
                }`}
                aria-describedby={described}
                aria-invalid={invalid ? true : ariaInvalid}
                onClick={(event) => {
                  onClick?.(event);
                  const element = event.currentTarget;
                  // Without DataTransfer the listed files could not be put back.
                  if (
                    event.defaultPrevented ||
                    !element.files?.length ||
                    typeof DataTransfer !== "function"
                  )
                    return;
                  picking.current = true;
                  element.value = "";
                }}
                onChange={(event) => {
                  const reopened = picking.current;
                  picking.current = false;
                  validate(Array.from(event.currentTarget.files || []), reopened);
                }}
              />
            </span>
            <p className="idsFileUpload-dragHint" aria-live="polite">
              {showDragHint ? text.dropHint : null}
            </p>
            {usage && (
              <p className="idsFileUpload-usage" id={usageId}>
                {usage}
              </p>
            )}
          </div>
          {listed > 0 && (
            <>
              <Divider
                className="idsFileUpload-divider"
                orientation="vertical"
                decorative
              />
              <ul
                ref={list}
                className={
                  managed
                    ? "idsFileUpload-result idsFileUpload-attachments"
                    : "idsFileUpload-result"
                }
                aria-label={managed ? text.attachmentList : text.selectedFiles}
                role="list"
              >
                {saved.map((item, index) => {
                  const metaId = `${id}-saved-${index}`;
                  return (
                    <li className="idsFileUpload-file" key={item.id}>
                      {fileInfo(
                        item.name,
                        metaId,
                        <>
                          {text.savedFile} · {sizeText(item.size)}
                          {item.description != null && <> · {item.description}</>}
                        </>
                      )}
                      {onAttachmentRemove && item.removable !== false && (
                        <IconButton
                          className="idsFileUpload-remove"
                          label={text.removeAttachment(item.name)}
                          aria-describedby={metaId}
                          color="danger"
                          size="sm"
                          disabled={disabled}
                          onClick={() => {
                            requestedRemoval.current = item.id;
                            onAttachmentRemove(item);
                          }}
                        >
                          <XIcon />
                        </IconButton>
                      )}
                    </li>
                  );
                })}
                {files.map((file, index) => (
                  <li
                    className="idsFileUpload-file"
                    key={`${file.name}-${index}`}
                  >
                    {managed ? (
                      fileInfo(
                        file.name,
                        `${id}-new-${index}`,
                        <>
                          {text.newFile} · {sizeText(file.size)}
                        </>
                      )
                    ) : (
                      <strong className="idsFileUpload-fileName">
                        {file.name}
                      </strong>
                    )}
                    <IconButton
                      className="idsFileUpload-remove"
                      label={text.remove(file.name)}
                      aria-describedby={managed ? `${id}-new-${index}` : undefined}
                      color="danger"
                      size="sm"
                      disabled={disabled}
                      onClick={() => removeFile(index)}
                    >
                      <XIcon />
                    </IconButton>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        {hasError ? (
          <p
            id={errorId}
            className={`idsField-helper idsField-error${
              classNames?.error ? ` ${classNames.error}` : ""
            }`}
            role="alert"
          >
            {message}
          </p>
        ) : (
          helperText != null && (
            <p
              id={helperId}
              className={`idsField-helper${
                classNames?.helperText ? ` ${classNames.helperText}` : ""
              }`}
            >
              {helperText}
            </p>
          )
        )}
      </div>
    </div>
  );
});
