import * as React from "react";
import { LockIcon } from "@idenflu/idf-ui-react/icons";
import { useEnhancedLayout } from "../shared/AppFrame";
import { Chip, Segmented } from "@idenflu/idf-ui-react";
import type { SettingValues } from "./data";
import { settingOf, valueText } from "./rules";

/** 사용자가 보게 될 로그인 화면입니다. 편집 중인 값과 지금 적용된 값을 같은 자리에서 바꿔 봅니다. */
export function SettingsPreview({ applied, draft }: { applied: SettingValues; draft: SettingValues }) {
  const enhanced = useEnhancedLayout();
  const [source, setSource] = React.useState("draft");
  const values = source === "draft" ? draft : applied;
  const text = (key: keyof SettingValues) => valueText(settingOf(key), values[key]);
  return (
    <section className="app-panel app-stack" aria-labelledby="settings-preview">
      <h2 className="set-title" id="settings-preview">로그인 화면</h2>
      <Segmented label="표시할 값" size="sm" value={source} onValueChange={setSource}
        options={[{ value: "draft", label: "편집 중" }, { value: "applied", label: "현재 적용" }]} />
      <div className="set-preview">
        {enhanced ? <span className="set-lock" aria-hidden="true"><LockIcon /></span> : <Chip size="sm" color={source === "draft" ? "warning" : "success"}>{source === "draft" ? "미리보기 · 적용 전" : "현재 적용 중"}</Chip>}
        <strong className="set-preview-name">{values.serviceName.trim() || "서비스 이름 없음"}</strong>
        {values.loginNotice.trim() && <p>{values.loginNotice.trim()}</p>}
        {enhanced && <div className="set-sample" aria-hidden="true"><span>아이디</span><span>비밀번호</span><strong>로그인</strong></div>}
        <ul className="app-plain-list app-sub">
          <li>{values.twoFactor ? "비밀번호와 인증 번호로 로그인" : "비밀번호로 로그인"}</li>
          <li>비밀번호 오류 {text("loginAttempts")}까지 허용</li>
          <li>{text("sessionMinutes")} 동안 사용하지 않으면 로그아웃</li>
        </ul>
      </div>
    </section>
  );
}
