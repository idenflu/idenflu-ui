import { dateOf } from "../shared/format";
import { addDays, weekOf } from "./dates";

export type Category = "meeting" | "outside" | "leave" | "deadline";
export type CalendarEvent = {
  id: string;
  title: string;
  category: Category;
  /** 종일 일정은 여러 날에 걸칠 수 있고, 시간을 정한 일정은 date와 endDate가 같습니다. */
  allDay: boolean;
  date: string;
  endDate: string;
  /** HH:MM입니다. 종일 일정은 null입니다. */
  start: string | null;
  end: string | null;
  /** 회의실을 쓰지 않으면 빈 문자열입니다. */
  room: string;
  memo: string;
};
/** 화면에서 입력하는 값입니다. 지운 날짜는 null입니다. */
export type EventInput = Omit<CalendarEvent, "id" | "date" | "endDate"> & { date: string | null; endDate: string | null };

export const categories: Record<Category, { label: string; color: "info" | "success" | "warning" | "danger" }> = {
  meeting: { label: "회의", color: "info" },
  outside: { label: "외근", color: "success" },
  leave: { label: "휴가", color: "warning" },
  deadline: { label: "마감", color: "danger" },
};
export const rooms = ["한강룸", "남산룸", "세미나실"].map((value) => ({ value, label: value }));

/** 언제 열어도 이번 주가 비지 않도록 오늘을 기준으로 만듭니다. */
export function createEvents(today = dateOf(new Date())): CalendarEvent[] {
  const monday = weekOf(today)[1];
  let sequence = 0;
  const timed = (title: string, category: Category, date: string, start: string, end: string, room = "", memo = ""): CalendarEvent =>
    ({ id: `E-${(sequence += 1)}`, title, category, allDay: false, date, endDate: date, start, end, room, memo });
  const allDay = (title: string, category: Category, date: string, endDate = date): CalendarEvent =>
    ({ id: `E-${(sequence += 1)}`, title, category, allDay: true, date, endDate, start: null, end: null, room: "", memo: "" });
  return [
    timed("분기 계획 검토", "meeting", today, "10:00", "11:00", "남산룸", "지난 분기 지표를 미리 읽고 참석합니다."),
    timed("고객사 방문", "outside", today, "13:00", "16:00", "", "판교역 1번 출구에서 만나 함께 이동합니다."),
    timed("일대일 면담", "meeting", today, "15:00", "15:30"),
    allDay("견적서 제출", "deadline", today),
    timed("주간 회의", "meeting", monday, "09:00", "09:50", "한강룸"),
    timed("주간 회의", "meeting", addDays(monday, 7), "09:00", "09:50", "한강룸"),
    timed("주간 회의", "meeting", addDays(monday, -7), "09:00", "09:50", "한강룸"),
    timed("디자인 검토", "meeting", addDays(monday, 1), "16:30", "17:30", "세미나실"),
    allDay("김서연 연차", "leave", addDays(monday, 3), addDays(monday, 4)),
    timed("보안 교육", "meeting", addDays(monday, 9), "14:00", "15:30", "세미나실"),
    timed("협력사 미팅", "outside", addDays(monday, -4), "11:00", "12:00"),
    allDay("월 결산", "deadline", addDays(monday, 10)),
  ];
}
