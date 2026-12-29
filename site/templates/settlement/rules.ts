import { won } from "../shared/format";
import type { Adjustment, Closing, Deposit, LedgerEntry, PartnerId, Period } from "./data";

/** 한 기간의 원본과 조정 기록입니다. 합계와 대사 결과는 저장하지 않고 이 값에서 계산합니다. */
export type Book = { period: Period; ledger: LedgerEntry[]; deposits: Deposit[]; adjustments: Adjustment[]; closing: Closing | null };

/*
 * 거래번호가 같은 원장과 입금을 한 거래로 봅니다. 이 예제의 기준이므로 서비스에 맞게 바꾸세요.
 * - 입금을 모두 더해 원장과 같으면 나눠 입금했어도 일치입니다.
 * - 금액이 다르고 같은 금액의 입금이 두 번 이상 있으면 중복 후보입니다. 실제 중복인지는 사람이 확인합니다.
 */
export const results = {
  match: { label: "일치", basis: "거래번호가 같은 원장과 입금의 금액이 같습니다." },
  amount: { label: "금액 차이", basis: "거래번호는 같지만 원장과 입금의 금액이 다릅니다." },
  noDeposit: { label: "입금 누락", basis: "원장에 있는 거래번호로 들어온 입금이 없습니다." },
  noLedger: { label: "원장 누락", basis: "입금에 적힌 거래번호가 원장에 없습니다." },
  duplicate: { label: "중복 후보", basis: "같은 거래번호와 금액으로 두 번 이상 입금됐습니다. 입금일과 적요를 비교하세요." },
} as const;
export type Result = keyof typeof results;

export type Match = {
  reference: string;
  partner: PartnerId;
  date: string;
  ledger: LedgerEntry | null;
  deposits: Deposit[];
  adjustments: Adjustment[];
  result: Result;
  /** 원장 − 입금입니다. */
  difference: number;
  adjusted: number;
  /** 차액 − 조정입니다. 0이 아니면 미해결입니다. */
  residual: number;
};

export const sum = (items: readonly { amount: number }[]) => items.reduce((total, { amount }) => total + amount, 0);

function resultOf(entry: LedgerEntry | null, deposits: readonly Deposit[], difference: number): Result {
  if (!entry) return "noLedger";
  if (!deposits.length) return "noDeposit";
  if (difference === 0) return "match";
  return new Set(deposits.map(({ amount }) => amount)).size < deposits.length ? "duplicate" : "amount";
}

export function matchesOf(book: Book): Match[] {
  const references = [...new Set([...book.ledger, ...book.deposits].map(({ reference }) => reference))].sort();
  return references.map((reference) => {
    const entry = book.ledger.find((item) => item.reference === reference) ?? null;
    const deposits = book.deposits.filter((item) => item.reference === reference);
    const adjustments = book.adjustments.filter((item) => item.reference === reference);
    const difference = (entry?.amount ?? 0) - sum(deposits);
    const adjusted = sum(adjustments.filter((item) => !item.canceled));
    const { partner, date } = entry ?? deposits[0];
    return { reference, partner, date, ledger: entry, deposits, adjustments, result: resultOf(entry, deposits, difference), difference, adjusted, residual: difference - adjusted };
  });
}

export function totalsOf(matches: readonly Match[]) {
  const ledger = matches.reduce((total, match) => total + (match.ledger?.amount ?? 0), 0);
  const deposit = matches.reduce((total, match) => total + sum(match.deposits), 0);
  const adjusted = matches.reduce((total, match) => total + match.adjusted, 0);
  // 부족한 금액과 더 들어온 금액이 서로 지워질 수 있으므로 미해결은 금액이 아니라 건수로 판단합니다.
  return { ledger, deposit, difference: ledger - deposit, adjusted, residual: ledger - deposit - adjusted, open: matches.filter((match) => match.residual !== 0).length };
}

/** 부호 대신 말로 적습니다. */
export const gap = (value: number) => (value === 0 ? "없음" : `${won(Math.abs(value))} ${value > 0 ? "부족" : "초과"}`);
/** 미해결이면 남은 금액을, 조정했으면 조정했다는 사실을 알립니다. */
export const stateOf = (match: Match) => (match.residual !== 0 ? "미해결" : match.difference !== 0 ? "조정 완료" : "확인 완료");
