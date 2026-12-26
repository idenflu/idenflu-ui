import * as React from "react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  ConfirmDialog,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Tabs,
  TextField,
} from "@idenflu/idf-ui-react";
import { DownloadIcon, XIcon } from "@idenflu/idf-ui-react/icons";
import { download, ThemeSummary } from "./labels";
import {
  backupText,
  clearLibrary,
  deleteTheme,
  dropUnreadable,
  failureText,
  maxThemeTitle,
  saveTheme,
  type SavedTheme,
  type ThemeLibrary,
} from "./library";
import { themePresets } from "./presets";
import type { ThemeSettings } from "./settings";
import type { LibraryControl } from "./use-library";

const savedAtText = (value: string) =>
  new Date(value).toLocaleString("ko-KR", { dateStyle: "medium", timeStyle: "short" });

/** Saves only when asked. A name in use shows what is there, and only a separate button replaces it. */
export function SaveThemeDialog({ settings, title, settle, onSaved }: {
  settings: ThemeSettings;
  /** The saved theme being edited, offered as the name. */
  title: string;
  settle: LibraryControl["settle"];
  onSaved: (title: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState("");
  const [error, setError] = React.useState<string>();
  const [conflict, setConflict] = React.useState<SavedTheme>();
  const field = React.useRef<HTMLInputElement>(null);
  const change = (next: string) => {
    setText(next);
    setError(undefined);
    setConflict(undefined);
  };
  const save = (replace?: string) => {
    const result = settle(saveTheme(text, settings, { replace }));
    if (result.ok) {
      setOpen(false);
      if (result.library.status === "ready") onSaved(result.library.themes[0].title);
      return;
    }
    setError(failureText(result));
    setConflict(result.reason === "exists" ? result.theme : undefined);
    field.current?.focus();
  };
  return (
    <>
      <Button onClick={() => { change(title); setOpen(true); }}>테마 저장</Button>
      <Dialog open={open} onOpenChange={setOpen} initialFocusRef={field}>
        <header>
          <DialogTitle>테마 저장</DialogTitle>
          <IconButton label="테마 저장 닫기" onClick={() => setOpen(false)}><XIcon /></IconButton>
        </header>
        <DialogContent>
          <form
            id="theme-save"
            className="theme-editor-form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <TextField
              ref={field}
              label="저장할 이름"
              value={text}
              maxLength={maxThemeTitle}
              autoComplete="off"
              error={error}
              helperText="이 브라우저에만 저장합니다. 파일 이름으로 쓰는 테마 이름과 따로 정합니다."
              onChange={(event) => change(event.target.value)}
            />
            <dl className="theme-editor-pair">
              {conflict && (
                <div>
                  <dt>저장된 테마 · {savedAtText(conflict.savedAt)}</dt>
                  <dd><ThemeSummary settings={conflict.settings} /></dd>
                </div>
              )}
              <div>
                <dt>지금 저장할 설정</dt>
                <dd><ThemeSummary settings={settings} /></dd>
              </div>
            </dl>
          </form>
        </DialogContent>
        <DialogActions>
          <Button variant="outline" color="secondary" onClick={() => setOpen(false)}>취소</Button>
          {conflict && <Button color="danger" onClick={() => save(conflict.savedAt)}>덮어쓰기</Button>}
          <Button type="submit" form="theme-save">저장</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

function ThemeItem({ title, detail, settings, onOpen, onDelete }: {
  title: string;
  detail: string;
  settings: ThemeSettings;
  onOpen: () => void;
  onDelete?: () => void;
}) {
  return (
    <li>
      <div>
        <strong>{title}</strong>
        <p>{detail}</p>
        <ThemeSummary settings={settings} />
      </div>
      <div className="theme-editor-item-actions">
        <Button variant="outline" color="secondary" size="sm" aria-label={`${title} 열기`} onClick={onOpen}>열기</Button>
        {onDelete && (
          <Button variant="outline" color="danger" size="sm" aria-label={`${title} 삭제`} onClick={onDelete}>삭제</Button>
        )}
      </div>
    </li>
  );
}

type Removal = { kind: "theme"; title: string } | { kind: "unreadable" } | { kind: "damaged" };

function StorageNotice({ library, onRemove }: { library: ThemeLibrary; onRemove: (removal: Removal) => void }) {
  if (library.status === "blocked") {
    return (
      <Alert severity="warning">
        <AlertTitle>저장된 테마를 읽을 수 없습니다</AlertTitle>
        <AlertDescription>브라우저가 저장소 사용을 막고 있습니다. 프리셋은 그대로 쓸 수 있고, 편집한 테마는 설정 JSON으로 내려받아 보관해주세요.</AlertDescription>
      </Alert>
    );
  }
  const count = library.status === "ready" ? library.unreadable.length : 0;
  if (library.status === "ready" && !count) return null;
  return (
    <Alert severity="warning">
      <AlertTitle>{count ? `읽을 수 없는 테마 ${count}개가 있습니다` : "저장된 테마 목록이 손상됐습니다"}</AlertTitle>
      <AlertDescription>
        <p>
          {count
            ? "다른 테마는 정상으로 쓸 수 있습니다. 읽을 수 없는 항목은 지우기 전까지 그대로 둡니다."
            : "원본은 지우기 전까지 그대로 두며, 그동안 새 테마를 저장할 수 없습니다. 원본을 내려받은 뒤 비워주세요."}
        </p>
        <div className="theme-editor-item-actions">
          <Button variant="outline" color="secondary" size="sm" onClick={() => download("saved-themes-backup.json", backupText(library), "application/json")}>
            <DownloadIcon />원본 내려받기
          </Button>
          <Button variant="outline" color="danger" size="sm" onClick={() => onRemove({ kind: count ? "unreadable" : "damaged" })}>
            {count ? "읽을 수 없는 항목 지우기" : "목록 비우기"}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}

const removalText = (removal: Removal) => {
  if (removal.kind === "theme") return { title: `‘${removal.title}’ 테마를 삭제할까요?`, description: "이 브라우저에 저장한 테마를 지웁니다. 지금 편집하는 테마와 내려받은 파일은 그대로입니다." };
  if (removal.kind === "unreadable") return { title: "읽을 수 없는 항목을 지울까요?", description: "정상으로 읽은 테마는 남고, 읽을 수 없는 항목은 되돌릴 수 없습니다." };
  return { title: "저장된 테마 목록을 비울까요?", description: "손상된 원본을 지우며 되돌릴 수 없습니다. 필요하면 먼저 원본을 내려받아 주세요." };
};

/** Saved themes and presets. Opening one replaces the edit, which the page can bring back. */
export function OpenThemeDialog({ library, settle, onOpenTheme }: LibraryControl & {
  onOpenTheme: (settings: ThemeSettings, title: string, saved: boolean) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [removal, setRemoval] = React.useState<Removal | null>(null);
  const [error, setError] = React.useState<string>();
  const [message, setMessage] = React.useState("");
  const status = React.useRef<HTMLParagraphElement>(null);
  const themes = library.status === "ready" ? library.themes : [];
  const choose = (settings: ThemeSettings, title: string, saved: boolean) => {
    setOpen(false);
    onOpenTheme(settings, title, saved);
  };
  const ask = (next: Removal) => {
    setError(undefined);
    setRemoval(next);
  };
  const remove = () => {
    if (!removal) return;
    const result = settle(removal.kind === "theme" ? deleteTheme(removal.title) : removal.kind === "unreadable" ? dropUnreadable() : clearLibrary());
    if (!result.ok && result.reason !== "missing") {
      setError(failureText(result));
      return;
    }
    setRemoval(null);
    setMessage(!result.ok ? failureText(result) : removal.kind === "theme" ? `‘${removal.title}’ 테마를 삭제했습니다.` : "읽을 수 없는 내용을 지웠습니다.");
    // The pressed button is gone with its row, so the result takes the focus the dialog would return.
    requestAnimationFrame(() => requestAnimationFrame(() => status.current?.focus()));
  };
  const text = removal && removalText(removal);
  return (
    <>
      <Button variant="outline" color="secondary" onClick={() => { setMessage(""); setOpen(true); }}>테마 열기</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <header>
          <DialogTitle>테마 열기</DialogTitle>
          <IconButton label="테마 열기 닫기" onClick={() => setOpen(false)}><XIcon /></IconButton>
        </header>
        <DialogContent>
          <p ref={status} className="theme-editor-dialog-status" role="status" tabIndex={-1}>{message}</p>
          <Tabs
            key={String(open)}
            label="테마 종류"
            defaultValue={themes.length || library.status !== "ready" || library.unreadable.length ? "saved" : "presets"}
            items={[
              {
                value: "saved",
                label: `저장된 테마 ${themes.length}`,
                content: (
                  <div className="theme-editor-form">
                    <StorageNotice library={library} onRemove={ask} />
                    {themes.length > 0 && (
                      <ul className="theme-editor-items" aria-label="저장된 테마">
                        {themes.map((theme) => (
                          <ThemeItem
                            key={theme.title}
                            title={theme.title}
                            detail={`${theme.settings.name} · ${savedAtText(theme.savedAt)} 저장`}
                            settings={theme.settings}
                            onOpen={() => choose(theme.settings, theme.title, true)}
                            onDelete={() => ask({ kind: "theme", title: theme.title })}
                          />
                        ))}
                      </ul>
                    )}
                    {library.status === "ready" && !themes.length && !library.unreadable.length && (
                      <p>저장한 테마가 없습니다. 편집한 뒤 테마 저장에서 이름을 붙여 보관할 수 있습니다.</p>
                    )}
                  </div>
                ),
              },
              {
                value: "presets",
                label: "프리셋",
                content: (
                  <ul className="theme-editor-items" aria-label="프리셋">
                    {themePresets.map((preset) => (
                      <ThemeItem
                        key={preset.id}
                        title={preset.title}
                        detail={preset.description}
                        settings={preset.settings}
                        onOpen={() => choose(preset.settings, preset.title, false)}
                      />
                    ))}
                  </ul>
                ),
              },
            ]}
          />
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={removal !== null}
        onOpenChange={(next) => { if (!next) setRemoval(null); }}
        title={text?.title ?? ""}
        description={text?.description}
        confirmLabel={removal?.kind === "damaged" ? "비우기" : "삭제"}
        destructive
        error={error}
        onConfirm={remove}
      />
    </>
  );
}
