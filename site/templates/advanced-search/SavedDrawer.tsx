import * as React from "react";
import { Alert, Chip, Drawer, DrawerContent, DrawerTitle, EmptyState, IconButton } from "@idenflu/idf-ui-react";
import { StarFillIcon, StarIcon, TrashIcon, XIcon } from "@idenflu/idf-ui-react/icons";
import { ConfirmAction } from "../shared/ConfirmAction";
import { useFocusFallback, useLast } from "../shared/hooks";
import { messageOf } from "../shared/server";
import type { SavedQuery } from "./data";
import { describeQuery } from "./query";

export function SavedDrawer({ open, list, isApplied, onClose, onOpen, onFavorite, onRemove }: {
  open: boolean;
  list: SavedQuery[];
  isApplied: (item: SavedQuery) => boolean;
  onClose: () => void;
  onOpen: (item: SavedQuery) => void;
  onFavorite: (item: SavedQuery) => Promise<void>;
  onRemove: (item: SavedQuery) => Promise<void>;
}) {
  const [pending, setPending] = React.useState<string | null>(null);
  const [failure, setFailure] = React.useState("");
  const [removing, setRemoving] = React.useState<SavedQuery | null>(null);
  const removed = useLast(removing);
  const title = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(title, removing !== null);
  React.useEffect(() => setFailure(""), [open]);
  const toggle = async (item: SavedQuery) => {
    setPending(item.id);
    setFailure("");
    try {
      await onFavorite(item);
    } catch (error) {
      setFailure(`‘${item.name}’ 즐겨찾기를 바꾸지 못했습니다. ${messageOf(error)}`);
    } finally {
      setPending(null);
    }
  };
  return (
    <>
      <Drawer open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
        <header>
          <DrawerTitle ref={title} tabIndex={-1}>저장한 조건</DrawerTitle>
          <IconButton label="저장한 조건 닫기" variant="ghost" color="secondary" onClick={onClose}><XIcon /></IconButton>
        </header>
        <DrawerContent>
          <div className="app-stack">
            {failure && <Alert severity="danger" role="alert">{failure}</Alert>}
            {list.length > 0
              ? (
                <ul className="adv-saved">
                  {list.map((item) => (
                    <li key={item.id}>
                      <div>
                        <button type="button" className="app-text-button" onClick={() => onOpen(item)}>{item.name}</button>
                        {isApplied(item) && <> <Chip size="sm" color="info">적용 중</Chip></>}
                        <span className="app-sub">{describeQuery(item.query)}</span>
                      </div>
                      <IconButton label={`‘${item.name}’ 즐겨찾기`} aria-pressed={item.favorite} variant="ghost" color="secondary"
                        loading={pending === item.id} disabled={pending !== null} onClick={() => void toggle(item)}>
                        {item.favorite ? <StarFillIcon /> : <StarIcon />}
                      </IconButton>
                      <IconButton label={`‘${item.name}’ 삭제`} variant="ghost" color="secondary" disabled={pending !== null} onClick={() => setRemoving(item)}><TrashIcon /></IconButton>
                    </li>
                  ))}
                </ul>
              )
              : <EmptyState size="sm" title="저장한 조건이 없습니다" description="조건을 적용한 뒤 검색 결과 위의 ‘조건 저장’을 누르세요." />}
          </div>
        </DrawerContent>
      </Drawer>
      <ConfirmAction open={removing !== null} onClose={() => setRemoving(null)} title="저장한 조건을 삭제할까요?" confirmLabel="삭제" destructive
        onConfirm={async () => {
          if (!removed) return;
          await onRemove(removed);
          keepFocus();
        }}>
        {removed && `‘${removed.name}’ 조건이 목록과 즐겨찾기에서 사라집니다. 지금 보고 있는 검색 결과는 바뀌지 않습니다.`}
      </ConfirmAction>
    </>
  );
}
