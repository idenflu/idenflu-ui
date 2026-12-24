import * as React from "react";
import {
  Button, SelectableList, SelectableListItem, Splitter, TextField,
} from "@idenflu/idf-ui-react";
import { FileTextIcon, CalendarIcon, UsersIcon, PanelLeftIcon, RotateIcon } from "@idenflu/idf-ui-react/icons";

const pages = [
  { name: "개요", icon: FileTextIcon, text: "공통 컴포넌트와 문서 사이트를 정비합니다." },
  { name: "일정", icon: CalendarIcon, text: "10월 20일 시작 · 11월 4일 중간 검토" },
  { name: "멤버", icon: UsersIcon, text: "김민수 · 이서연 · 박지훈" },
] as const;

const initial = 36;

export function ProjectPanels({ navBackground = false }: { navBackground?: boolean }) {
  const [width, setWidth] = React.useState(initial);
  const [page, setPage] = React.useState(0);
  return (
    <div style={{
      maxWidth: 760, border: "1px solid var(--ids-border)",
      borderRadius: "var(--ids-control-radius)",
      color: "var(--ids-text)", background: "var(--ids-surface-raised)",
      fontFamily: "var(--ids-font-family-body)", fontSize: "var(--ids-font-size-body)",
      lineHeight: "var(--ids-line-height-body)",
    }}>
      <style>{`
        .projectPanels { container-type: inline-size; }
        .projectPanels .projectPanelNav {
          border-top: 0;
          padding-block-start: var(--ids-space-04);
        }
        .projectPanelNav button {
          justify-content: flex-start;
          gap: var(--ids-space-02);
          min-height: var(--ids-space-10);
          padding-block: var(--ids-space-02);
          border-bottom: 0;
          color: var(--ids-text);
        }
        .projectPanelNav button[aria-current="true"] {
          color: var(--ids-text-accent);
          font-weight: var(--ids-font-weight-medium);
        }
        ${navBackground ? `
        /* 왼쪽 패널부터 24px 손잡이 가운데의 세로선까지 배경을 채웁니다. */
        .projectPanels {
          background: linear-gradient(to right,
            var(--ids-surface) calc((100% - 24px) * ${width / 100} + 12px), transparent 0);
          border-end-start-radius: max(0px, var(--ids-control-radius) - 1px);
        }` : ""}
        @media (forced-colors: active) {
          .projectPanelNav button[aria-current="true"] { text-decoration: underline; }
        }
        @container (max-width: 360px) {
          .projectPanelNav button { justify-content: center; padding-inline: var(--ids-space-01); }
          .projectPanelNav .projectPanelIcon { display: none; }
        }
      `}</style>
      <div style={{
        display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between",
        padding: "var(--ids-space-02)", borderBottom: "1px solid var(--ids-border)",
      }}>
        <span style={{ display: "flex", alignItems: "center", gap: "var(--ids-space-02)" }}>
          <PanelLeftIcon /> {width}% / {100 - width}%
        </span>
        <Button size="sm" color="secondary" variant="ghost" onClick={() => setWidth(initial)}>
          <RotateIcon />기본 너비
        </Button>
      </div>
      <Splitter
        label="프로젝트 탐색 너비" className="projectPanels"
        value={width} defaultValue={initial} min={28} max={57} step={2}
        onValueChange={setWidth}
        start={
          <SelectableList className="projectPanelNav" aria-label="내용 선택">
            {pages.map(({ name, icon: PageIcon }, index) => (
              <SelectableListItem key={name} aria-current={page === index}
                onClick={() => setPage(index)}>
                <PageIcon className="projectPanelIcon" />{name}
              </SelectableListItem>
            ))}
          </SelectableList>
        }
        end={
          <div style={{ display: "grid", minWidth: 0, gap: "var(--ids-space-02)", padding: "var(--ids-space-03)" }}>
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
