import * as React from "react";
import { cva } from "class-variance-authority";
import { XIcon } from "../../icons";
import { RequiredMark } from "../../shared/RequiredMark";
import { type FieldClassNames } from "../../shared/field-types";
import { hasFieldError } from "../../shared/field-error";
import { Divider } from "../divider/Divider";
import { IconButton } from "../icon-button/IconButton";

export interface FileUploadProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "onChange"
  > {
  label?: React.ReactNode;
  triggerLabel?: React.ReactNode;
  /** Keep the label accessible while hiding it visually. */
  hideLabel?: boolean;
  labelPosition?: "top" | "left";
  helperText?: React.ReactNode;
  error?: React.ReactNode;
  /** Added to the outer field that holds the label, picker and messages. Use classNames.input for the file input. */
  className?: string;
  /** Classes for inner elements. Supported keys: label, input, helperText, error. */
  classNames?: FieldClassNames;
  /**
   * Controlled selection. The list and the input's files follow this array, so
   * apply onFilesChange results here and pass [] to clear after an upload.
   */
  files?: readonly File[];
  onFilesChange?: (files: File[]) => void;
  onInvalidFiles?: (message: string) => void;
  maxSizeBytes?: number;
  /**
   * 'clear' (default) empties the selection and marks the field invalid.
   * 'keep' rejects the whole selection and keeps the previous valid files.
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
  label = "첨부 파일",
  triggerLabel = "파일 선택",
  hideLabel = false,
  labelPosition = "top",
  helperText,
  error,
  files: controlledFiles,
  onFilesChange,
  onInvalidFiles,
  maxSizeBytes,
  invalidFileBehavior = "clear",
  disabled,
  required,
  id: providedId,
  className,
  classNames,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  ...props
}, ref) {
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
  // A message describes the files it was raised for. When a controlled owner
  // replaces them (for example [] after an upload), the message and validity go.
  // keep: the rejected selection never became the value, so the field stays valid.
  const [storedValidation, setValidation] = React.useState<{
    message: string;
    keep: boolean;
    files: readonly File[];
  } | null>(null);
  const validation =
    storedValidation && sameFiles(storedValidation.files, files)
      ? storedValidation
      : null;
  const message = validation?.message || error;
  const hasError = hasFieldError(message);
  const invalid = (!!validation && !validation.keep) || hasFieldError(error);
  const helperId = `${id}-help`;
  const errorId = `${id}-error`;
  const described =
    [describedBy, hasError ? errorId : helperText != null && helperId]
      .filter(Boolean)
      .join(" ") || undefined;
  const effectiveLabelPosition = hideLabel ? "top" : labelPosition;
  const commit = (next: File[]) => {
    setInternalFiles(next);
    onFilesChange?.(next);
  };
  const latest = React.useRef({ controlled, files, onFilesChange });
  // The submitted input.files, the list and the callbacks describe one selection.
  React.useEffect(() => {
    latest.current = { controlled, files, onFilesChange };
    if (!input.current) return;
    setInputFiles(input.current, files);
    if (storedValidation && !validation) {
      input.current.setCustomValidity("");
      setValidation(null);
    }
  });
  React.useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    let active = true;
    const reset = (event: Event) => {
      queueMicrotask(() => {
        if (active && !event.defaultPrevented) {
          input.current?.setCustomValidity("");
          setValidation(null);
          setInternalFiles([]);
          // Uncontrolled resets stay silent as before; a controlled owner must clear its files.
          const current = latest.current;
          if (current.controlled && current.files.length)
            current.onFilesChange?.([]);
        }
      });
    };
    form.addEventListener("reset", reset);
    return () => {
      active = false;
      form.removeEventListener("reset", reset);
    };
  }, []);
  const validate = (next: File[]) => {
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
    const message = next.some((file) => !matches(file))
      ? "지원하지 않는 파일 형식입니다."
      : maxSizeBytes != null && next.some((file) => file.size > maxSizeBytes)
      ? "파일 크기가 허용 범위를 초과합니다."
      : "";
    const element = input.current;
    if (!message) {
      setValidation(null);
      element?.setCustomValidity("");
      if (element) setInputFiles(element, next);
      commit(next);
      return;
    }
    // Dialog selections already replaced input.files; restore the previous files.
    if (
      invalidFileBehavior === "keep" &&
      (!element || setInputFiles(element, files))
    ) {
      element?.setCustomValidity("");
      setValidation({
        message: files.length
          ? `${message} 기존 파일 ${files.length}개를 유지합니다.`
          : message,
        keep: true,
        files,
      });
      onInvalidFiles?.(message);
      return;
    }
    setValidation({ message, keep: false, files: [] });
    element?.setCustomValidity(message);
    if (element) element.value = "";
    setInternalFiles([]);
    onInvalidFiles?.(message);
    onFilesChange?.([]);
  };
  const removeFile = (index: number) => {
    const element = input.current;
    if (!element || disabled) return;
    const next = files.filter((_, fileIndex) => fileIndex !== index);
    setInputFiles(element, next);
    element.setCustomValidity("");
    element.focus();
    setValidation(null);
    commit(next);
  };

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
        {required && !hideLabel && <RequiredMark />}
      </label>
      <div className="idsField-body">
        <div
          className="idsFileUpload-dropzone"
          data-dragging={showDragHint ? "" : undefined}
          onDragOver={(event) => {
            if (!disabled && event.dataTransfer.types.includes("Files")) {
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
            if (disabled || !input.current) return;
            const dropped = Array.from(event.dataTransfer.files);
            if (dropped.length === 0) return;
            validate(props.multiple ? dropped : dropped.slice(0, 1));
          }}
        >
          <div className="idsFileUpload-picker">
            <span
              className="idsFileUpload-trigger idsControl idsButton-root idsButton-outline idsButton-primary"
              data-size="md"
            >
              <span aria-hidden="true">{triggerLabel}</span>
              <input
                {...props}
                ref={input}
                id={id}
                type="file"
                required={required}
                disabled={disabled}
                className={`idsFileUpload-input${
                  classNames?.input ? ` ${classNames.input}` : ""
                }`}
                aria-describedby={described}
                aria-invalid={invalid ? true : ariaInvalid}
                onChange={(event) =>
                  validate(Array.from(event.currentTarget.files || []))
                }
              />
            </span>
            <p className="idsFileUpload-dragHint" aria-live="polite">
              {showDragHint ? "마우스를 놓으면 파일이 업로드 됩니다." : null}
            </p>
          </div>
          {files.length > 0 && (
            <>
              <Divider
                className="idsFileUpload-divider"
                orientation="vertical"
                decorative
              />
              <ul
                className="idsFileUpload-result"
                aria-label="선택한 파일"
                role="list"
              >
                {files.map((file, index) => (
                  <li
                    className="idsFileUpload-file"
                    key={`${file.name}-${index}`}
                  >
                    <strong className="idsFileUpload-fileName">
                      {file.name}
                    </strong>
                    <IconButton
                      className="idsFileUpload-remove"
                      label={`${file.name} 제거`}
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
            className={`idsFileUpload-error idsField-helper idsField-error${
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
