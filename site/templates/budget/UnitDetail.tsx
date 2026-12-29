import { Button, Heading } from "@idenflu/idf-ui-react";
import { won } from "../shared/format";
import { changeText, kinds } from "./History";
import { childrenOf, leftText, pathOf, rateText, rowOf, unitOf, type Budget } from "./rules";

/** 고른 조직의 위치와 한도, 최근 변경입니다. 팀이면 집행을, 상위 조직이면 하위 배분을 처리합니다. */
export function UnitDetail({ budget, id, onAllocate, onSpend }: { budget: Budget; id: string; onAllocate: () => void; onSpend: () => void }) {
  const row = rowOf(budget, id);
  const { parent } = unitOf(budget.units, id);
  const parentRow = parent === null ? null : rowOf(budget, parent);
  const recent = budget.changes.filter((change) => change.unit === id || childrenOf(budget.units, id).some((unit) => unit.id === change.unit)).slice(0, 4);
  const cells = [
    ["배정액", won(row.budget)], ["집행액", won(row.spent)], ["잔액", leftText(row.left)], ["집행률", rateText(row)],
    ...(row.free === null ? [] : [["하위에 나눠 준 금액", won(row.budget - row.free)], ["미배분", won(row.free)]]),
    ...(parentRow ? [["상위 조직 한도", won(parentRow.budget)], ["상위 조직 미배분", won(parentRow.free ?? 0)]] : []),
  ];
  return (
    <div className="app-stack bud-detail">
      <div>
        <Heading as="h2" size="sm">{row.name}</Heading>
        <p className="app-note">{pathOf(budget.units, id).join(" / ")}</p>
      </div>
      <dl className="bud-lines">{cells.map(([label, value]) => <div key={label}><dt>{label}</dt><dd className="app-number">{value}</dd></div>)}</dl>
      {row.free === null
        ? (
          <div className="app-stack">
            <Button disabled={row.left <= 0} onClick={onSpend}>집행 등록</Button>
            {row.left <= 0 && <p className="app-note">{row.budget === 0 ? "배정한 예산이 없습니다." : "남은 예산이 없습니다."} 상위 조직에서 예산을 나눠 준 뒤 등록하세요.</p>}
          </div>
        )
        : <Button onClick={onAllocate}>하위 예산 배분</Button>}
      <section className="app-stack" aria-label="최근 변경">
        <Heading as="h3" size="sm">최근 변경</Heading>
        {recent.length ? (
          <ul className="bud-recent">
            {recent.map((change) => (
              <li key={change.id}>
                <span>{change.unit !== id && `${unitOf(budget.units, change.unit).name} · `}{kinds[change.kind]} <span className="app-number">{changeText(change)}</span></span>
                <span className="app-sub">{change.note && `${change.note} · `}{change.at} · {change.by}</span>
              </li>
            ))}
          </ul>
        ) : <p className="app-note">변경한 기록이 없습니다.</p>}
      </section>
    </div>
  );
}
