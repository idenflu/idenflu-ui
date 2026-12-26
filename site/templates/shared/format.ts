export const number = (value: number) => value.toLocaleString("ko-KR");
export const won = (value: number) => `${number(value)}원`;
/** 큰 금액을 만 원 단위로 줄여 적습니다. */
export const manwon = (value: number) => `${number(Math.round(value / 10000))}만원`;

const pad = (value: number) => String(value).padStart(2, "0");
export const dateOf = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
/** 처리 이력에 남기는 현재 시각입니다. 문자열 순서와 시간 순서가 같습니다. */
export function now() {
  const date = new Date();
  return `${dateOf(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
