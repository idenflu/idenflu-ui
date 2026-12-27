import * as React from "react";
import { Button, Chip, EmptyState, Heading, Segmented, Select, Switch } from "@idenflu/idf-ui-react";
import { dateOf } from "../shared/format";
import { useFocusFallback, useMedia } from "../shared/hooks";
import type { Desk } from "./api";
import { noticeKinds, type Notice, type NoticeKind } from "./data";
import { useReturn } from "./route";

export type Filter = {
  kind: NoticeKind | "all";
  unreadOnly: boolean;
  /** '읽지 않은 알림만' 보는 동안 읽은 알림입니다. 조건을 바꿀 때까지 목록에 남겨 보던 자리를 잃지 않게 합니다. */
  kept: readonly string[];
};
export const firstFilter: Filter = { kind: "all", unreadOnly: false, kept: [] };

function groupsOf(notices: readonly Notice[]) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const names = new Map([[dateOf(new Date()), "오늘"], [dateOf(yesterday), "어제"]]);
  const groups = new Map<string, Notice[]>([["오늘", []], ["어제", []], ["지난 알림", []]]);
  for (const notice of notices) groups.get(names.get(notice.at.slice(0, 10)) ?? "지난 알림")!.push(notice);
  return [...groups].filter(([, items]) => items.length > 0);
}

export function Inbox({ desk, filter, onFilterChange, returnTo, pending, onOpen, onMark, onMarkAll }: {
  desk: Desk;
  filter: Filter;
  onFilterChange: (filter: Filter) => void;
  returnTo: string | null;
  /** 읽음 상태를 저장하고 있는 알림입니다. */
  pending: readonly string[];
  onOpen: (notice: Notice) => void;
  onMark: (notice: Notice) => void;
  onMarkAll: (ids: string[]) => Promise<boolean>;
}) {
  const wide = useMedia("(min-width: 721px)");
  const list = React.useRef<HTMLDivElement>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const keepFocus = useFocusFallback(heading);
  useReturn(list, returnTo);

  const { kind, unreadOnly, kept } = filter;
  const listed = desk.notices.filter((notice) => !unreadOnly || !notice.read || kept.includes(notice.id));
  const shown = listed.filter((notice) => kind === "all" || notice.kind === kind);
  const unread = shown.filter((notice) => !notice.read).map((notice) => notice.id);
  const change = (next: Partial<Filter>) => onFilterChange({ kind, unreadOnly, kept: [], ...next });
  const options = [
    { value: "all", label: `전체 ${listed.length}` },
    ...Object.entries(noticeKinds).map(([value, label]) => ({ value, label: `${label} ${listed.filter((notice) => notice.kind === value).length}` })),
  ];
  const changeKind = (value: string) => change({ kind: value as Filter["kind"] });
  const doneWorks = desk.works.filter((work) => work.done).map((work) => work.id);
  const saving = pending.length > 0;

  return (
    <section className="app-stack" aria-labelledby="ntf-title">
      <div className="ntf-conditions">
        {wide
          ? <Segmented label="알림 유형" size="sm" value={kind} onValueChange={changeKind} options={options} />
          : <div className="ntf-kind"><Select label="알림 유형" hideLabel value={kind} onValueChange={changeKind} options={options} /></div>}
        <Switch size="sm" label="읽지 않은 알림만" checked={unreadOnly} onChange={(event) => change({ unreadOnly: event.target.checked })} />
      </div>
      <div className="app-section-head">
        <Heading as="h2" size="sm" id="ntf-title" ref={heading} tabIndex={-1}>
          {kind === "all" ? "알림" : `${noticeKinds[kind]} 알림`} {shown.length}건 · 읽지 않음 {unread.length}건
        </Heading>
        {unread.length > 0 && (
          <Button size="sm" variant="outline" color="secondary" loading={saving && pending.length === unread.length} disabled={saving}
            onClick={async () => { if (await onMarkAll(unread)) keepFocus(); }}>{unread.length}건 모두 읽음</Button>
        )}
      </div>
      {shown.length === 0 && (desk.notices.length === 0
        ? <EmptyState titleAs="p" title="받은 알림이 없습니다" description="결재 요청이나 언급이 오면 여기에 나타납니다." />
        : <EmptyState titleAs="p" title={unreadOnly ? "읽지 않은 알림이 없습니다" : "이 유형의 알림이 없습니다"}
            actions={<Button variant="outline" color="secondary" onClick={() => { onFilterChange(firstFilter); heading.current?.focus(); }}>모든 알림 보기</Button>} />)}
      <div ref={list} className="app-stack">
        {groupsOf(shown).map(([name, notices]) => (
          <section key={name} aria-label={name}>
            <Heading as="h3" size="sm" className="ntf-group">{name}</Heading>
            <ul className="ntf-list">
              {notices.map((notice) => (
                <li key={notice.id} data-unread={notice.read ? undefined : "true"}>
                  <span className="ntf-dot">{!notice.read && <span className="app-hidden">읽지 않음</span>}</span>
                  <div className="ntf-body">
                    <div className="app-row">
                      <button type="button" className="app-text-button" data-item={notice.id} onClick={() => onOpen(notice)}>{notice.title}</button>
                      <Chip size="sm" variant="outline">{noticeKinds[notice.kind]}</Chip>
                      {doneWorks.includes(notice.work) && <Chip size="sm" color="success">처리 완료</Chip>}
                    </div>
                    <span>{notice.detail}</span>
                    <span className="app-sub">{notice.from} · {notice.at}</span>
                  </div>
                  <Button className="ntf-mark" size="sm" variant="ghost" color="secondary" loading={pending.length === 1 && pending[0] === notice.id} disabled={saving}
                    aria-label={`${notice.title} ${noticeKinds[notice.kind]} 알림, ${notice.read ? "읽지 않음으로" : "읽음으로"} 표시`} onClick={() => onMark(notice)}>
                    {notice.read ? "읽지 않음으로" : "읽음으로"} 표시
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
