import * as React from "react";
import {
  Button, Icon, SelectableList, SelectableListItem, Splitter, TextField,
} from "@idenflu/idf-ui-react";

const pages = [
  { name: "개요", icon: "file-text", text: "공통 컴포넌트와 문서 사이트를 정비합니다." },
  { name: "일정", icon: "calendar", text: "10월 20일 시작 · 11월 4일 중간 검토" },
  { name: "멤버", icon: "users", text: "김민수 · 이서연 · 박지훈" },
] as const;

const initial = 36;

export function ProjectPanels() {
  const [width, setWidth] = React.useState(initial);
  const [page, setPage] = React.useState(0);
  return (
    <div style={{
      maxWidth: 760, border: "1px solid var(--border)",
      color: "var(--text)", background: "var(--surface-raised)",
      fontFamily: "var(--font-family-body)", fontSize: "var(--font-size-body)",
      lineHeight: "var(--line-height-body)",
    }}>
      <style>{`
        .projectPanels { container-type: inline-size; }
        .projectPanels button {
          justify-content: flex-start;
          gap: var(--space-02);
          color: var(--text);
        }
        @container (max-width: 360px) {
          .projectPanels button { justify-content: center; padding-inline: var(--space-01); }
          .projectPanels button .idsIcon-root { display: none; }
        }
      `}</style>
      <div style={{
        display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between",
        padding: "var(--space-02)", background: "var(--surface)",
      }}>
        <span style={{ display: "flex", alignItems: "center", gap: "var(--space-02)" }}>
          <Icon name="panel-left" /> {width}% / {100 - width}%
        </span>
        <Button size="sm" color="secondary" variant="ghost" onClick={() => setWidth(initial)}>
          <Icon name="rotate" />기본 너비
        </Button>
      </div>
      <Splitter
        label="프로젝트 탐색 너비" className="projectPanels"
        value={width} defaultValue={initial} min={28} max={57} step={2}
        onValueChange={setWidth}
        start={
          <SelectableList aria-label="내용 선택">
            {pages.map(({ name, icon }, index) => (
              <SelectableListItem key={name} aria-current={page === index}
                onClick={() => setPage(index)}>
                <Icon name={icon} />{name}
              </SelectableListItem>
            ))}
          </SelectableList>
        }
        end={
          <div style={{ display: "grid", minWidth: 0, gap: "var(--space-02)", padding: "var(--space-03)" }}>
            <small>PRJ-001</small>
            <strong>디자인 시스템 v2</strong>
            <span>{pages[page].text}</span>
            <TextField label="메모" placeholder="내용 입력" />
          </div>
        }
      />
    </div>
  );
}
