import * as React from "react";
import {
  Button, CommandPalette, Dialog, DialogContent, DialogTitle,
} from "@idenflu/idf-ui-react";
import { FolderIcon, SearchIcon } from "@idenflu/idf-ui-react/icons";

const projects = ["디자인 시스템 v2", "모바일 앱 온보딩", "파트너 포털"].map((label, i) => ({
  id: String(i), label, group: "프로젝트", icon: <FolderIcon />,
}));

export function SearchDialogExample() {
  const [open, setOpen] = React.useState(false);
  const [selected, setSelected] = React.useState("");
  const input = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing ||
          event.altKey || event.shiftKey || !(event.ctrlKey || event.metaKey) ||
          event.key.toLowerCase() !== "k" || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      setOpen(true);
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <>
      <Button onClick={() => setOpen(true)}><SearchIcon />빠른 검색</Button>
      <output>{selected && "선택한 프로젝트 · " + selected}</output>
      <Dialog size={520} open={open} onOpenChange={setOpen} initialFocusRef={input} closeOnBackdrop>
        <header>
          <DialogTitle>빠른 검색</DialogTitle>
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>닫기</Button>
        </header>
        <DialogContent>
          {open && (
            <CommandPalette ref={input} label="프로젝트 검색" items={projects}
              onSelect={(item) => {
                setSelected(item.label);
                setOpen(false);
              }} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
