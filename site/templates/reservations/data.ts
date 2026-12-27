import { dateOf } from "../shared/format";
import { addDays } from "./rules";

export type Kind = "meeting" | "training" | "studio";
export type Facility = { id: string; name: string; kind: Kind; floor: string; capacity: number };
export type Reservation = {
  id: string;
  facility: string;
  /** YYYY-MM-DD입니다. */
  date: string;
  /** HH:MM이며 30분 단위입니다. */
  start: string;
  end: string;
  purpose: string;
  people: number;
  owner: string;
};
/** 화면에서 입력하는 값입니다. 지운 날짜와 인원은 null입니다. */
export type ReservationInput = Pick<Reservation, "facility" | "start" | "end" | "purpose"> & { date: string | null; people: string | null };

/** 로그인한 사용자입니다. 자기 예약만 바꾸거나 취소할 수 있습니다. */
export const me = "김서연";
export const kinds: Record<Kind, string> = { meeting: "회의실", training: "교육장", studio: "스튜디오" };
export const facilities: Facility[] = [
  { id: "hangang", name: "한강룸", kind: "meeting", floor: "3층", capacity: 4 },
  { id: "namsan", name: "남산룸", kind: "meeting", floor: "3층", capacity: 8 },
  { id: "bukhansan", name: "북한산룸", kind: "meeting", floor: "5층", capacity: 12 },
  { id: "main", name: "대회의실", kind: "meeting", floor: "7층", capacity: 24 },
  { id: "seminar", name: "세미나실", kind: "training", floor: "4층", capacity: 20 },
  { id: "training", name: "교육장", kind: "training", floor: "2층", capacity: 40 },
  { id: "studio", name: "촬영 스튜디오", kind: "studio", floor: "지하 1층", capacity: 6 },
];
export const facilityOf = (id: string) => facilities.find((facility) => facility.id === id)!;

/** 언제 열어도 오늘과 내일의 예약이 보이도록 오늘을 기준으로 만듭니다. */
export function createReservations(today = dateOf(new Date())): Reservation[] {
  let sequence = 0;
  const book = (days: number, facility: string, start: string, end: string, purpose: string, people: number, owner: string): Reservation =>
    ({ id: `R-${(sequence += 1)}`, facility, date: addDays(today, days), start, end, purpose, people, owner });
  return [
    book(0, "hangang", "09:00", "10:00", "채용 면접", 3, "박지훈"),
    book(0, "hangang", "14:00", "15:00", "일대일 면담", 2, me),
    book(0, "hangang", "16:00", "17:30", "광고 시안 검토", 4, "이도윤"),
    book(0, "namsan", "08:30", "11:00", "주간 업무 공유", 7, "최유진"),
    book(0, "namsan", "13:30", "15:00", "협력사 미팅", 6, "정하준"),
    book(0, "namsan", "15:30", "17:00", "개발 일정 조율", 5, "박지훈"),
    book(0, "bukhansan", "10:00", "12:00", "고객 요구 사항 정리", 9, "한지우"),
    book(0, "bukhansan", "14:00", "18:00", "설계 워크숍", 11, "정하준"),
    book(0, "main", "09:00", "12:00", "임원 회의", 14, "오민서"),
    book(0, "main", "13:00", "17:00", "분기 실적 발표", 22, "오민서"),
    book(0, "seminar", "14:00", "16:00", "보안 교육", 18, "한지우"),
    book(0, "training", "09:00", "18:00", "신입 사원 교육", 32, "최유진"),
    book(0, "studio", "10:00", "13:00", "제품 사진 촬영", 4, "이도윤"),
    book(1, "hangang", "09:30", "10:30", "채용 면접", 3, "박지훈"),
    book(1, "namsan", "10:00", "11:30", "설계 검토", 6, me),
    book(1, "bukhansan", "13:00", "15:00", "예산 검토", 8, "오민서"),
    book(1, "main", "08:00", "20:00", "전사 행사 준비", 20, "최유진"),
    book(1, "studio", "09:00", "12:00", "인터뷰 영상 촬영", 5, "이도윤"),
    book(2, "studio", "08:00", "20:00", "신제품 영상 촬영", 6, "이도윤"),
    book(5, "training", "14:00", "16:00", "사내 도구 교육", 25, me),
    book(-1, "namsan", "10:00", "11:00", "주간 회의", 6, me),
    book(-1, "seminar", "13:00", "15:00", "안전 교육", 16, "한지우"),
  ];
}

/** 화면을 연 뒤 다른 사람이 넣은 예약입니다. 내일 14시에 스튜디오를 예약하면 서버가 거절하는 상황을 볼 수 있습니다. */
export const createArrival = (today = dateOf(new Date())): Reservation =>
  ({ id: "R-arrival", facility: "studio", date: addDays(today, 1), start: "14:00", end: "15:00", purpose: "채용 홍보 촬영", people: 3, owner: "정하준" });
