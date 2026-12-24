import * as React from "react";
import { CommandPalette } from "@idenflu/idf-ui-react";
import { FolderIcon, UsersIcon, SunIcon, MoonIcon } from "@idenflu/idf-ui-react/icons";

export function QuickSearchExample() {
  const [project, setProject] = React.useState("디자인 시스템 v2");
  const [owner, setOwner] = React.useState("");
  const [dark, setDark] = React.useState(false);
  const items = [
    { id: "p1", group: "프로젝트", icon: <FolderIcon />,
      label: "디자인 시스템 v2", description: "PRJ-001" },
    { id: "p2", group: "프로젝트", icon: <FolderIcon />,
      label: "모바일 앱 온보딩", description: "PRJ-002" },
    { id: "assign", group: "작업", icon: <UsersIcon />,
      label: "멤버 배정하기", description: "김민수", keywords: ["담당자"] },
    { id: "theme", group: "작업", icon: dark ? <SunIcon /> : <MoonIcon />,
      label: dark ? "기본 테마로 전환" : "다크 모드로 전환", keywords: ["테마"] },
  ];
  const [query, setQuery] = React.useState("");

  return (
    <div data-theme={dark ? "dark" : undefined} style={{
      maxWidth: 560, background: "var(--ids-surface-raised)", color: "var(--ids-text)",
      padding: "var(--ids-space-03)", border: "1px solid var(--ids-border)",
      borderRadius: "var(--ids-control-radius)",
    }}>
      <CommandPalette label="프로젝트 또는 작업 검색" items={items}
        query={query} onQueryChange={setQuery}
        onSelect={(item) => {
          if (item.id === "theme") setDark(!dark);
          else if (item.id === "assign") setOwner("김민수");
          else {
            setProject(item.label);
            setOwner("");
          }
          setQuery("");
        }}
      />
      <output style={{ display: "block", padding: "var(--ids-space-03)", background: "var(--ids-surface)" }}>
        {project} · 담당자 {owner || "미지정"}
      </output>
    </div>
  );
}
