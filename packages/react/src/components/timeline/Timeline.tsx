import { cva } from "class-variance-authority";
import * as React from "react";
import { Chip } from "../chip/Chip";

/** Timeline에 표시하는 기록 한 건입니다. */
export interface TimelineItem {
  /** 기록을 구분하는 안정적인 식별자입니다. 같은 시각이나 상태가 반복돼도 서로 달라야 합니다. */
  id: string;
  /** 기록의 제목입니다. */
  title: React.ReactNode;
  /** 화면에 표시할 발생 시각입니다. 시간대 변환과 형식은 앱이 정한 문구를 그대로 표시합니다. */
  time: React.ReactNode;
  /**
   * time 요소의 dateTime에 넣는 값입니다. 2026-11-08T09:30:00+09:00처럼 적습니다. 생략하면 time을
   * 일반 글로 표시합니다.
   * @defaultValue undefined
   */
  dateTime?: string;
  /**
   * 작업한 사람이나 시스템의 이름입니다.
   * @defaultValue undefined
   */
  actor?: React.ReactNode;
  /**
   * 제목 아래에 표시하는 본문입니다.
   * @defaultValue undefined
   */
  description?: React.ReactNode;
  /**
   * 승인·반려처럼 결과를 글로 적습니다. 색만으로 상태를 전달하지 않도록 색은 이 문구와 함께
   * 적용합니다.
   * @defaultValue undefined
   */
  status?: React.ReactNode;
  /**
   * 상태 문구와 표시점의 색입니다.
   * @defaultValue 'neutral'
   */
  color?: "neutral" | "primary" | "info" | "success" | "warning" | "danger";
  /**
   * 표시점 안의 장식 아이콘입니다. 보조 기술은 읽지 않으므로 뜻은 title이나 status에 적습니다.
   * @defaultValue undefined
   */
  icon?: React.ReactNode;
  /**
   * 상세 보기처럼 이 기록에서 실행할 Link나 Button입니다.
   * @defaultValue undefined
   */
  action?: React.ReactNode;
}

/** Timeline의 내부 요소에 기본 클래스 뒤로 추가하는 클래스입니다. */
export interface TimelineClassNames {
  /** 기록 한 건의 li입니다. */
  item?: string;
  /** 기록의 제목입니다. */
  title?: string;
  /** 발생 시각입니다. */
  time?: string;
  /** 작업한 사람입니다. */
  actor?: string;
  /** 본문입니다. */
  description?: string;
  /** action을 감싼 요소입니다. */
  action?: string;
}

export interface TimelineProps
  extends Omit<React.OlHTMLAttributes<HTMLOListElement>, "children"> {
  /** 표시할 순서대로 정렬한 기록입니다. 컴포넌트는 순서를 바꾸지 않습니다. */
  items: readonly TimelineItem[];
  /**
   * 내부 요소에 클래스를 추가합니다. item, title, time, actor, description, action 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: TimelineClassNames;
}

const timelineClasses = cva("idsTimeline-root");
const itemClasses = cva("idsTimeline-item", {
  variants: {
    color: {
      neutral: "idsTimeline-neutral",
      primary: "idsTimeline-primary",
      info: "idsTimeline-info",
      success: "idsTimeline-success",
      warning: "idsTimeline-warning",
      danger: "idsTimeline-danger",
    },
  },
  defaultVariants: { color: "neutral" },
});

const shown = (content: React.ReactNode) =>
  content != null && typeof content !== "boolean" && content !== "";
const withClass = (base: string, extra?: string) => (extra ? `${base} ${extra}` : base);

/** 작업 이력과 승인 내역처럼 일어난 일을 순서대로 읽는 세로 목록입니다. */
export const Timeline = React.forwardRef<HTMLOListElement, TimelineProps>(
  function Timeline({ items, classNames, className, ...props }, ref) {
    return (
      // A list without markers loses its list semantics in Safari unless the role is explicit.
      <ol
        role="list"
        {...props}
        ref={ref}
        className={timelineClasses({ className })}
      >
        {items.map((item) => (
          <li key={item.id} className={itemClasses({ color: item.color, className: classNames?.item })}>
            <span className="idsTimeline-marker" aria-hidden="true">
              {item.icon}
            </span>
            <div className="idsTimeline-content">
              <div className="idsTimeline-heading">
                <span className={withClass("idsTimeline-title", classNames?.title)}>{item.title}</span>
                {shown(item.status) && (
                  <Chip size="sm" color={item.color}>
                    {item.status}
                  </Chip>
                )}
              </div>
              <div className="idsTimeline-meta">
                {item.dateTime ? (
                  <time className={classNames?.time} dateTime={item.dateTime}>{item.time}</time>
                ) : (
                  <span className={classNames?.time}>{item.time}</span>
                )}
                {shown(item.actor) && <span className={classNames?.actor}>{item.actor}</span>}
              </div>
              {shown(item.description) && (
                <div className={withClass("idsTimeline-description", classNames?.description)}>
                  {item.description}
                </div>
              )}
              {shown(item.action) && (
                <div className={withClass("idsTimeline-action", classNames?.action)}>{item.action}</div>
              )}
            </div>
          </li>
        ))}
      </ol>
    );
  }
);
