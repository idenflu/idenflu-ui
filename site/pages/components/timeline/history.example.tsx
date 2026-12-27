import { Button, Timeline, type TimelineItem } from "@idenflu/idf-ui-react";
import { CheckIcon, PlusIcon } from "@idenflu/idf-ui-react/icons";
import * as React from "react";

// The app orders the records and formats the times in the time zone it chooses.
const history: TimelineItem[] = [
  { id: "created", title: "프로젝트를 만들었습니다.", time: "11월 6일 09:00", dateTime: "2026-11-06T09:00:00+09:00", actor: "김서연", icon: <PlusIcon /> },
  { id: "member", title: "팀원을 초대했습니다.", time: "11월 6일 09:00", dateTime: "2026-11-06T09:00:00+09:00", actor: "김서연", description: "디자인팀 이도윤\n개발팀 박지우" },
  { id: "done", title: "첫 작업을 마쳤습니다.", time: "11월 8일 17:40", dateTime: "2026-11-08T17:40:00+09:00", actor: "이도윤", status: "완료", color: "success", icon: <CheckIcon /> },
];

export function HistoryTimeline() {
  const [opened, setOpened] = React.useState("");
  return (
    <>
      <Timeline
        aria-label="프로젝트 작업 이력"
        items={history.map((item) =>
          item.id === "done"
            ? { ...item, action: <Button size="sm" variant="outline" color="secondary" onClick={() => setOpened("첫 작업")}>상세 보기</Button> }
            : item
        )}
      />
      <p role="status">{opened && `${opened} 상세를 열었습니다.`}</p>
    </>
  );
}
