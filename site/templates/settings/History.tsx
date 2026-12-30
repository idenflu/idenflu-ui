import { EmptyState, Timeline } from "@idenflu/idf-ui-react";
import type { HistoryEntry } from "./data";
import { settingOf } from "./rules";

export function SettingsHistory({ history }: { history: HistoryEntry[] }) {
  if (!history.length) return (
    <EmptyState titleAs="h2" title="적용한 변경이 없습니다" description="모든 설정이 기본값입니다. 설정을 바꿔 적용하면 바꾼 사람과 내용이 여기에 남습니다." />
  );
  return (
    <Timeline aria-label="적용 이력" items={history.map(({ id, at, by, reason, items }) => ({
      id, time: at, dateTime: at.replace(" ", "T"), actor: by, title: reason || `설정 ${items.length}건 변경`,
      description: (
        <ul className="app-plain-list">
          {items.map((item) => (
            <li key={item.key}>
              {settingOf(item.key).label} · {item.from} <span aria-hidden="true">→</span><span className="app-hidden">에서</span> <strong>{item.to}</strong>
            </li>
          ))}
        </ul>
      ),
    }))} />
  );
}
