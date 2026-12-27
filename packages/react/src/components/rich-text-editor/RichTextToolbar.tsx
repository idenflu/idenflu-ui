import * as React from "react";
import {
  CheckIcon,
  ImageIcon,
  KeyboardArrowDownIcon,
  LinkIcon,
  ListIcon,
  RedoIcon,
  TableIcon,
  UndoIcon,
} from "../../icons";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { Button } from "../button/Button";
import { DropdownMenu, DropdownMenuDivider, DropdownMenuItem } from "../dropdown-menu/DropdownMenu";
import { IconButton, type IconButtonProps } from "../icon-button/IconButton";
import { NumberField } from "../number-field/NumberField";
import { Popover } from "../popover/Popover";
import { Checkbox } from "../selection/Checkbox";
import { TextField } from "../text-field/TextField";
import type { EditorController } from "./controller";
import {
  canIndent,
  changeTable,
  currentTable,
  deleteSelection,
  formatSelection,
  indent,
  insertContent,
  insertTable,
  isCollapsed,
  kindOf,
  linkRange,
  selectedImage,
  selectedTextBlocks,
  setKind,
  toggleList,
  updateImage,
  type BlockKind,
  type Selection,
  type TableAction,
} from "./edits";
import { BoldIcon, IndentIcon, ItalicIcon, OrderedListIcon, OutdentIcon, StrikeIcon, UnderlineIcon } from "./icons";
import type { RichTextEditorMessages } from "../locale/rich-text-editor-messages";
import { markNames, typedLink, type RichTextMark } from "./model";
import { imageTypes } from "./use-image-uploads";

export type OpenTool = "link" | "table" | "image" | null;

const tool = { "data-ids-rich-text-tool": "" };
const toolsOf = (toolbar: HTMLElement) =>
  Array.from(toolbar.querySelectorAll<HTMLButtonElement>("[data-ids-rich-text-tool]"));

const markTools: Record<RichTextMark, readonly [icon: React.ReactNode, keys: string]> = {
  bold: [<BoldIcon />, "B"],
  italic: [<ItalicIcon />, "I"],
  underline: [<UnderlineIcon />, "U"],
  strike: [<StrikeIcon />, "Shift+X"],
};
const maxRows = 30, maxColumns = 10;
const tableGroups: readonly (readonly TableAction[])[] = [
  ["row-above", "row-below", "column-before", "column-after", "header-row"],
  ["delete-row", "delete-column", "delete-table"],
];

/** Enter applies a popup instead of submitting the form around the editor. */
function PopupForm({
  submitLabel,
  onSubmit,
  extra,
  children,
}: {
  submitLabel: string;
  onSubmit: () => void;
  extra?: React.ReactNode;
  children: React.ReactNode;
}) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const input = root.current?.querySelector("input");
    input?.focus();
    input?.select();
  }, []);
  return (
    <div
      ref={root}
      className="idsRichTextEditor-form"
      onKeyDown={(event) => {
        const field = event.target as HTMLInputElement;
        if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (field.tagName !== "INPUT") return;
        event.preventDefault();
        onSubmit();
      }}
    >
      {children}
      <div className="idsRichTextEditor-formActions">
        {extra}
        <Button size="sm" onClick={onSubmit}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}

/** The first address in a range. */
function linkIn({ doc }: EditorController, selection: Selection) {
  let link: string | undefined;
  formatSelection({ doc, selection }, (marks) => {
    link ??= marks.link;
    return marks;
  });
  return link;
}

function LinkForm({ controller, text, close }: ToolFormProps) {
  const [range] = React.useState(() => linkRange(controller));
  const [current] = React.useState(() => linkIn(controller, range));
  const [address, setAddress] = React.useState(current ?? "");
  const [label, setLabel] = React.useState("");
  const [failed, setFailed] = React.useState(false);
  const adding = isCollapsed(range);
  const apply = () => {
    const link = typedLink(address);
    if (!link) return setFailed(true);
    close();
    controller.run((edit) =>
      adding
        ? insertContent(edit, [{ text: label.trim() || address.trim(), link }])
        : {
            ...formatSelection({ doc: edit.doc, selection: range }, (marks) => ({ ...marks, link })),
            selection: edit.selection,
          }
    );
  };
  return (
    <PopupForm
      submitLabel={current ? text.apply : text.insert}
      onSubmit={apply}
      extra={
        current && (
          <>
            <a className="idsRichTextEditor-openLink" href={current} target="_blank" rel="noopener noreferrer">
              {text.linkOpen}
            </a>
            <Button
              size="sm"
              variant="outline"
              color="secondary"
              onClick={() => {
                close();
                controller.run((edit) => ({
                  ...formatSelection({ doc: edit.doc, selection: range }, ({ link: _, ...marks }) => marks),
                  selection: edit.selection,
                }));
              }}
            >
              {text.linkRemove}
            </Button>
          </>
        )
      }
    >
      <TextField
        label={text.linkAddress}
        inputMode="url"
        autoComplete="off"
        placeholder="https://"
        value={address}
        error={failed ? text.linkInvalid : undefined}
        onChange={(event) => {
          setAddress(event.target.value);
          setFailed(false);
        }}
      />
      {adding && (
        <TextField
          label={text.linkText}
          autoComplete="off"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
        />
      )}
    </PopupForm>
  );
}

function TableForm({ controller, text, close }: ToolFormProps) {
  const [rows, setRows] = React.useState<string | null>("3");
  const [columns, setColumns] = React.useState<string | null>("3");
  const [header, setHeader] = React.useState(true);
  const count = (value: string | null, max: number) => Math.min(max, Math.max(1, Math.trunc(Number(value)) || 1));
  return (
    <PopupForm
      submitLabel={text.insert}
      onSubmit={() => {
        close();
        controller.run((edit) => insertTable(edit, count(rows, maxRows), count(columns, maxColumns), header));
      }}
    >
      <div className="idsRichTextEditor-formRow">
        <NumberField label={text.tableRows} min="1" max={String(maxRows)} value={rows} onValueChange={setRows} />
        <NumberField
          label={text.tableColumns}
          min="1"
          max={String(maxColumns)}
          value={columns}
          onValueChange={setColumns}
        />
      </div>
      <Checkbox
        label={text.tableHeaderRow}
        checked={header}
        onChange={(event) => setHeader(event.target.checked)}
      />
    </PopupForm>
  );
}

function ImageForm({ controller, text, close }: ToolFormProps) {
  const [alt, setAlt] = React.useState(() => selectedImage(controller)?.alt ?? "");
  return (
    <PopupForm
      submitLabel={text.apply}
      onSubmit={() => {
        close();
        controller.run((edit) => updateImage(edit, alt.trim()));
      }}
      extra={
        <Button
          size="sm"
          variant="outline"
          color="danger"
          onClick={() => {
            close();
            controller.run(deleteSelection);
          }}
        >
          {text.imageRemove}
        </Button>
      }
    >
      <TextField
        label={text.imageAlt}
        helperText={text.imageAltHelp}
        autoComplete="off"
        value={alt}
        onChange={(event) => setAlt(event.target.value)}
      />
    </PopupForm>
  );
}

interface ToolFormProps {
  controller: EditorController;
  text: RichTextEditorMessages;
  close: () => void;
}

export interface RichTextToolbarProps extends Omit<ToolFormProps, "close"> {
  toolbarRef: React.RefObject<HTMLDivElement | null>;
  controls: string;
  className?: string;
  disabled: boolean;
  allowImages: boolean;
  open: OpenTool;
  onOpenChange: (open: OpenTool) => void;
  onFiles: (files: File[]) => void;
}

export function RichTextToolbar({
  controller,
  text,
  toolbarRef,
  controls,
  className,
  disabled,
  allowImages,
  open,
  onOpenChange,
  onFiles,
}: RichTextToolbarProps) {
  const [mac, setMac] = React.useState(false);
  React.useEffect(() => setMac(/Mac|iP(?:hone|ad|od)/.test(navigator.platform)), []);
  const file = React.useRef<HTMLInputElement>(null);
  const current = React.useRef<HTMLButtonElement | null>(null);
  // One stop for Tab; arrows move between the tools. The nodes hold it, so popups stay as they are.
  const keepOneStop = () => {
    if (!toolbarRef.current) return;
    const tools = toolsOf(toolbarRef.current);
    const enabled = tools.filter((item) => !item.disabled);
    if (!current.current || !enabled.includes(current.current)) current.current = enabled[0] ?? null;
    for (const item of tools) item.tabIndex = item === current.current ? 0 : -1;
  };
  useClientLayoutEffect(keepOneStop);

  const { marks } = controller;
  const blocks = selectedTextBlocks(controller);
  const image = selectedImage(controller);
  const inTable = !!currentTable(controller);
  const kinds = new Set(blocks.map(kindOf));
  const kind = kinds.size === 1 ? [...kinds][0] : null;
  const list = (name: "bullet" | "ordered") =>
    blocks.length > 0 && blocks.every((block) => block.type === "listItem" && block.list === name);
  const kindNames: Record<BlockKind, string> = {
    paragraph: text.paragraph,
    "heading-2": text.headings[2],
    "heading-3": text.headings[3],
    "heading-4": text.headings[4],
    quote: text.quote,
  };
  const kindName = kind && kind !== "listItem" ? kindNames[kind] : text.paragraph;

  const button = (
    label: string,
    icon: React.ReactNode,
    onClick: (() => void) | undefined,
    keys = "",
    props: Partial<IconButtonProps> = {}
  ) => (
    <IconButton
      {...tool}
      size="sm"
      label={label}
      tooltip={keys ? `${label} (${mac ? `⌘${keys.replace("Shift+", "⇧")}` : `Ctrl+${keys}`})` : true}
      aria-keyshortcuts={keys ? `Control+${keys} Meta+${keys}` : undefined}
      onClick={onClick}
      {...props}
      disabled={disabled || props.disabled}
    >
      {icon}
    </IconButton>
  );
  const popup = (name: Exclude<OpenTool, null>, label: string, trigger: React.ReactElement, form: React.ReactNode) => (
    <Popover
      key={name}
      label={label}
      trigger={trigger as React.ComponentProps<typeof Popover>["trigger"]}
      open={open === name && !disabled}
      onOpenChange={(next) => onOpenChange(next ? name : null)}
      classNames={{ popup: "idsRichTextEditor-popup" }}
    >
      {open === name && form}
    </Popover>
  );
  const form = { controller, text, close: () => onOpenChange(null) };

  return (
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label={text.toolbar}
      aria-controls={controls}
      className={`idsRichTextEditor-toolbar${className ? ` ${className}` : ""}`}
      onMouseDown={(event) => {
        // The caret stays in the text while a tool is pressed.
        if ((event.target as Element).closest("[data-ids-rich-text-tool]")) event.preventDefault();
      }}
      onFocus={(event) => {
        const target = event.target as Element as HTMLButtonElement;
        if (!target.hasAttribute("data-ids-rich-text-tool")) return;
        current.current = target;
        keepOneStop();
      }}
      onKeyDown={(event) => {
        const target = event.target as HTMLElement;
        if (event.defaultPrevented || !target.hasAttribute("data-ids-rich-text-tool")) return;
        if (event.key === "Escape" && target.getAttribute("aria-expanded") !== "true") {
          event.preventDefault();
          controller.focus();
          return;
        }
        const tools = toolsOf(event.currentTarget).filter((item) => !item.disabled);
        const index = tools.indexOf(target as HTMLButtonElement);
        const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: -1 }[event.key];
        if (next === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        tools[(next + tools.length) % tools.length].focus();
      }}
    >
      <div className="idsRichTextEditor-group">
        {button(text.undo, <UndoIcon />, () => { controller.travel(true); controller.focus(); }, "Z", { disabled: !controller.canUndo })}
        {button(text.redo, <RedoIcon />, () => { controller.travel(false); controller.focus(); }, "Shift+Z", { disabled: !controller.canRedo })}
      </div>
      <div className="idsRichTextEditor-group">
        <DropdownMenu
          size="sm"
          label={text.blockStyle(kindName)}
          onSelect={(value) => {
            controller.run((edit) => setKind(edit, value as BlockKind));
            // The menu gives focus back to its trigger right after this.
            queueMicrotask(() => controller.focus());
          }}
          trigger={
            <Button
              {...tool}
              size="sm"
              variant="ghost"
              color="secondary"
              className="idsRichTextEditor-kind"
              aria-label={text.blockStyle(kindName)}
              disabled={disabled || !blocks.length}
            >
              <span>{kindName}</span>
              <KeyboardArrowDownIcon />
            </Button>
          }
        >
          {(Object.keys(kindNames) as BlockKind[]).map((name) => (
            <DropdownMenuItem
              key={name}
              value={name}
              icon={<CheckIcon className={name === kind ? undefined : "idsRichTextEditor-unchecked"} />}
            >
              {kindNames[name]}
            </DropdownMenuItem>
          ))}
        </DropdownMenu>
      </div>
      <div className="idsRichTextEditor-group">
        {markNames.map((name) => (
          <React.Fragment key={name}>
            {button(text.marks[name], markTools[name][0], () => controller.toggleMark(name), markTools[name][1], {
              "aria-pressed": !!marks[name],
              disabled: !!image,
            })}
          </React.Fragment>
        ))}
      </div>
      <div className="idsRichTextEditor-group">
        {button(text.bulletList, <ListIcon />, () => controller.run((edit) => toggleList(edit, "bullet")), "Shift+8", {
          "aria-pressed": list("bullet"),
          disabled: !blocks.length,
        })}
        {button(text.orderedList, <OrderedListIcon />, () => controller.run((edit) => toggleList(edit, "ordered")), "Shift+7", {
          "aria-pressed": list("ordered"),
          disabled: !blocks.length,
        })}
        {button(text.outdent, <OutdentIcon />, () => controller.run((edit) => indent(edit, -1)), "", {
          disabled: !canIndent(controller, -1),
        })}
        {button(text.indent, <IndentIcon />, () => controller.run((edit) => indent(edit, 1)), "", {
          disabled: !canIndent(controller, 1),
        })}
      </div>
      <div className="idsRichTextEditor-group">
        {popup(
          "link",
          text.link,
          button(text.link, <LinkIcon />, undefined, "K", { disabled: !!image }),
          <LinkForm {...form} />
        )}
        {allowImages &&
          (image ? (
            popup("image", text.imageEdit, button(text.imageEdit, <ImageIcon />, undefined), <ImageForm {...form} />)
          ) : (
            <React.Fragment key="add">
              {button(text.imageAdd, <ImageIcon />, () => file.current?.click())}
              <input
                ref={file}
                type="file"
                hidden
                multiple
                accept={imageTypes.join(",")}
                aria-label={text.imageAdd}
                onChange={(event) => {
                  event.stopPropagation();
                  const files = Array.from(event.currentTarget.files ?? []);
                  // Picking the same file again must report a change.
                  event.currentTarget.value = "";
                  onFiles(files);
                  controller.focus();
                }}
              />
            </React.Fragment>
          ))}
        {inTable ? (
          <DropdownMenu
            key="edit-table"
            size="sm"
            label={text.tableEdit}
            trigger={button(text.tableEdit, <TableIcon />, undefined, "", { "aria-pressed": true })}
            onSelect={(value) => {
              controller.run((edit) => changeTable(edit, value as TableAction));
              queueMicrotask(() => controller.focus());
            }}
          >
            {tableGroups.map((actions, index) => (
              <React.Fragment key={actions[0]}>
                {index > 0 && <DropdownMenuDivider />}
                {actions.map((action) => (
                  <DropdownMenuItem key={action} value={action} color={index ? "danger" : "default"}>
                    {text.tableActions[action]}
                  </DropdownMenuItem>
                ))}
              </React.Fragment>
            ))}
          </DropdownMenu>
        ) : (
          popup(
            "table",
            text.tableInsert,
            button(text.tableInsert, <TableIcon />, undefined, "", { disabled: !!image }),
            <TableForm {...form} />
          )
        )}
      </div>
    </div>
  );
}
