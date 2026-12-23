import * as React from "react";
import { cva } from "class-variance-authority";
import { XIcon } from "../../icons";
import { RequiredMark } from "../../shared/RequiredMark";
import { type FieldClassNames } from "../../shared/field-types";
import { hasFieldError } from "../../shared/field-error";
import { useControlFormReset } from "../../shared/use-control-form-reset";
import { Divider } from "../divider/Divider";
import { IconButton } from "../icon-button/IconButton";
import { useLocale } from "../locale/LocaleProvider";

export interface FileUploadProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "onChange"
  > {
  label?: React.ReactNode;
  triggerLabel?: React.ReactNode;
  /** Keep the label accessible while hiding it visually. */
  hideLabel?: boolean;
  /** Content of the mark beside a required label. Overrides LocaleProvider requiredMark; false or null hides it. Visual only: required still decides validation. Defaults to the LocaleProvider mark, then the field.required text. */
  requiredMark?: React.ReactNode;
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
   * Most files the field may hold. A dialog pick or drop that would go over it
   * is rejected as a whole and invalidFileBehavior decides what happens to the
   * current files. With append the new files count together with the listed
   * ones after duplicates are skipped. The usage, such as "2/3개", is shown
   * under the trigger and described on the input. Defaults to undefined, which
   * adds no limit or usage.
   */
  maxFiles?: number;
  /**
   * Most bytes all files may add up to, checked like maxFiles after accept and
   * maxSizeBytes. The usage is shown in 1,024-based units, such as
   * "650 B/1,000 B" or "18.5 MB/20 MB". Defaults to undefined, which adds no
   * limit or usage.
   */
  maxTotalSizeBytes?: number;
  /**
   * With multiple, a new dialog selection or drop is added after the current files
   * instead of replacing them. A file with the same name, size and last modified
   * time as a listed file is skipped. Only the added files are validated, and
   * invalidFileBehavior decides what a rejected addition does to the current files.
   * Ignored without multiple. Defaults to false.
   */
  append?: boolean;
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
  disabled,
  required,
  requiredMark,
  id: providedId,
  className,
  classNames,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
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
  // The trigger tells whether the next pick adds to the listed files or replaces them.
  const adding = appending && files.length > 0;
  const triggerLabel = triggerLabelProp ?? (adding ? text.addFiles : text.trigger);
  // Usage follows the listed files, so removal, replacement and reset update it.
  const usage = [
    maxFiles != null && text.countUsage(files.length, maxFiles),
    maxTotalSizeBytes != null &&
      text.sizeUsage(
        formatFileSize(totalSize(files), locale),
        formatFileSize(maxTotalSizeBytes, locale)
      ),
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
  // The submitted input.files, the list and the callbacks describe one selection.
  React.useEffect(() => {
    if (!input.current) return;
    setInputFiles(input.current, files);
    if (storedValidation && !validation) {
      input.current.setCustomValidity("");
      setValidation(null);
    }
  });
  useControlFormReset(input, () => {
    input.current?.setCustomValidity("");
    setValidation(null);
    setInternalFiles([]);
    // Uncontrolled resets stay silent as before; a controlled owner must clear its files.
    if (controlled && files.length) onFilesChange?.([]);
  });
  /** Validates the picked or dropped files; in append mode they join the listed files. */
  const validate = (selection: File[]) => {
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
    // Replacing checks the new files alone; append checks them with the listed files.
    const next = appending ? appendFiles(files, selection) : selection;
    // Picking only listed files adds nothing, so no change is reported and no
    // limit can newly be exceeded.
    const changed = !appending || next.length > files.length;
    const message = selection.some((file) => !matches(file))
      ? text.unsupportedType
      : maxSizeBytes != null &&
        selection.some((file) => file.size > maxSizeBytes)
      ? text.tooLarge
      : changed && maxFiles != null && next.length > maxFiles
      ? text.tooManyFiles(maxFiles)
      : changed &&
        maxTotalSizeBytes != null &&
        totalSize(next) > maxTotalSizeBytes
      ? text.totalTooLarge(formatFileSize(maxTotalSizeBytes, locale))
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
        message: files.length
          ? text.keepExisting(message, files.length)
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
        {required && !hideLabel && <RequiredMark mark={requiredMark} />}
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
              <span id={triggerId} aria-hidden="true">
                {triggerLabel}
              </span>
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
              {showDragHint ? text.dropHint : null}
            </p>
            {usage && (
              <p className="idsFileUpload-usage" id={usageId}>
                {usage}
              </p>
            )}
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
                aria-label={text.selectedFiles}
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
                      label={text.remove(file.name)}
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
