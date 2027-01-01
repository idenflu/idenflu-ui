import * as React from "react";
import { Button, Chip, TextField, type TreeNode } from "@idenflu/idf-ui-react";
import { FilterIcon, LocationIcon, SearchIcon } from "@idenflu/idf-ui-react/icons";
import { documentHref } from "../document-routes";
import type { SearchDocument } from "./DocumentSearch";
import { menuGroup, type MenuMatch, type TextRange } from "../menu-filter";

function Marked({ text, range }: { text: string; range?: TextRange }) {
  if (!range) return <>{text}</>;
  return (
    <>
      {text.slice(0, range[0])}
      <mark className="docs-menu-mark">{text.slice(range[0], range[1])}</mark>
      {text.slice(range[1])}
    </>
  );
}

/** The matching documents under their menus, in menu order. The first menu stays flat, as in the full tree. */
export function filteredMenuItems(matches: readonly MenuMatch<SearchDocument>[], startGroup: string): TreeNode[] {
  const groups = new Map<string, MenuMatch<SearchDocument>[]>();
  for (const match of matches) {
    const group = menuGroup(match.item.group);
    const entries = groups.get(group);
    if (entries) entries.push(match);
    else groups.set(group, [match]);
  }
  return [...groups].flatMap<TreeNode>(([group, entries]) => {
    const children = entries.map(({ item, title, reason }) => ({
      value: item.route,
      href: documentHref(item.route),
      label: (
        <span className="docs-menu-match">
          <span><Marked text={item.title} range={title} /></span>
          {item.previewLabel && <Chip size="sm" variant="outline" color="info">{item.previewLabel}</Chip>}
          {!title && reason && (
            <span className="docs-menu-note">
              <span className="sr-only">일치한 {reason.kind} </span>
              {reason.text}
            </span>
          )}
        </span>
      ),
    }));
    if (group === startGroup) return children;
    return [{
      value: group,
      label: (
        <span className="docs-menu-match">
          <span><Marked text={group} range={entries.find((entry) => entry.group)?.group} /></span>{" "}
          <span className="docs-menu-note">{children.length}개</span>
        </span>
      ),
      children,
    }];
  });
}

/** Narrows the document menu by name. The document search in the top bar covers page contents. */
export const MenuFilter = React.forwardRef<HTMLInputElement, {
  query: string;
  onQueryChange: (query: string) => void;
  /** Moves focus from the field into the menu. */
  onEnterMenu: () => void;
  filtering: boolean;
  count: number;
  /** Title of the open document while the results leave it out. */
  hiddenDocument?: string;
  onShowCurrent: () => void;
}>(function MenuFilter({ query, onQueryChange, onEnterMenu, filtering, count, hiddenDocument, onShowCurrent }, ref) {
  // Announce the count once typing pauses instead of after every letter.
  const [announcement, setAnnouncement] = React.useState("");
  React.useEffect(() => {
    const text = !filtering ? "" : count ? `메뉴 ${count}개 일치` : "일치하는 메뉴 없음";
    const timer = window.setTimeout(() => setAnnouncement(text), 500);
    return () => window.clearTimeout(timer);
  }, [query, filtering, count]);
  return (
    <div className="docs-menu-filter">
      <TextField
        ref={ref}
        classNames={{ input: "docs-menu-filter-input" }}
        label="메뉴 필터"
        hideLabel
        type="search"
        size="sm"
        autoComplete="off"
        spellCheck={false}
        prefix={<FilterIcon className="docs-menu-filter-icon" />}
        prefixDecorative
        placeholder="메뉴 이름으로 좁히기"
        aria-controls="site-nav"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          if (event.key === "Escape" && query) {
            event.preventDefault();
            onQueryChange("");
          } else if (event.key === "ArrowDown" || (event.key === "Enter" && filtering)) {
            event.preventDefault();
            onEnterMenu();
          }
        }}
      />
      {filtering && count > 0 && (
        <div className="docs-menu-summary">
          <span>{count}개 일치</span>
          {hiddenDocument && (
            <Button
              type="button"
              variant="text"
              aria-label={`현재 문서 위치 보기, 필터를 지우고 ${hiddenDocument}로 이동`}
              onClick={onShowCurrent}
            >
              <LocationIcon />
              현재 문서 위치
            </Button>
          )}
        </div>
      )}
      <span className="sr-only" role="status">{announcement}</span>
    </div>
  );
});

export function MenuFilterEmpty({ query, onClear, onSearch }: {
  query: string;
  onClear: () => void;
  onSearch: () => void;
}) {
  return (
    <div className="docs-menu-empty">
      <p><strong>‘{query.trim()}’</strong>와 일치하는 메뉴가 없습니다.</p>
      <p className="docs-menu-note">메뉴 이름이나 관련어를 바꿔 보세요. 속성과 예제는 문서 검색에서 찾을 수 있습니다.</p>
      <Button type="button" size="sm" variant="outline" color="secondary" onClick={onClear}>필터 지우기</Button>
      <Button type="button" size="sm" variant="ghost" color="secondary" onClick={onSearch}>
        <SearchIcon />
        문서 검색에서 찾기
      </Button>
    </div>
  );
}
