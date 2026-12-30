import { Chip } from "@idenflu/idf-ui-react";
import { actions, type Action, type User } from "./data";
import type { Change } from "./rules";

const Names = ({ label, list }: { label: string; list: readonly Action[] }) =>
  list.length > 0 && <Chip size="sm" color={label === "추가" ? "success" : "danger"}>{list.map((action) => actions[action]).join("·")} {label}</Chip>;

/** 저장하면 바뀌는 권한과 영향받는 구성원입니다. 저장 전 확인과 역할 비교가 같은 내용을 보여 줍니다. */
export function Impact({ changes, members }: { changes: readonly Change[]; members: readonly User[] }) {
  const together = changes.some(({ added }) => added.includes("view") && added.length > 1);
  return (
    <div className="app-stack">
      <ul className="perm-changes" aria-label="바뀌는 권한">
        {changes.map((change) => (
          <li key={change.menu}><span>{change.menu}</span><span className="app-row"><Names label="추가" list={change.added} /><Names label="해제" list={change.removed} /></span></li>
        ))}
      </ul>
      {together && <p className="app-note">조회 권한이 없던 메뉴는 조회도 함께 켭니다.</p>}
      <p>{members.length ? `${members.slice(0, 3).map((user) => user.name).join(", ")}${members.length > 3 ? ` 외 ${members.length - 3}명` : ""}에게 바로 적용합니다.` : "아직 구성원이 없어 바로 영향을 받는 사람은 없습니다."}</p>
    </div>
  );
}
