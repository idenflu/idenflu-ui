import * as React from "react";
import { Button, Chip, Heading } from "@idenflu/idf-ui-react";
import type { CmsApi, Site } from "./api";
import { runResults, showTime } from "./rules";

/** 실제 앱에서는 지웁니다. 기다리지 않고 예약 결과를 확인하도록 예제 시각을 옮깁니다. */
export function Clock({ api, site, onChange }: { api: CmsApi; site: Site; onChange: (site: Site) => void }) {
  const { now, posts, runs } = site;
  const next = posts.flatMap((post) => post.scheduledAt ?? []).sort()[0];
  const minutes = next ? (Date.parse(`${next}Z`) - Date.parse(`${now}Z`)) / 60000 : 0;
  const titleId = React.useId();
  return (
    <section className="app-stack cms-clock" aria-labelledby={titleId}>
      <div>
        <Heading as="h2" size="sm" id={titleId}>예약 실행 확인</Heading>
        <p className="app-note" role="status">예제 시각 <strong className="app-number">{showTime(now)}</strong> · {next ? `다음 게시 ${showTime(next)}` : "예약한 공지 없음"}</p>
      </div>
      <div className="app-row">
        <Button size="sm" variant="outline" color="secondary" onClick={() => onChange(api.advance(30))}>30분 뒤로</Button>
        <Button size="sm" variant="outline" color="secondary" aria-disabled={!next || undefined} onClick={() => { if (next) onChange(api.advance(minutes)); }}>다음 게시 시각으로</Button>
        <Button size="sm" variant="outline" color="secondary" aria-disabled={!runs.length || undefined} onClick={() => { if (runs.length) onChange(api.runAgain()); }}>같은 작업 다시 실행</Button>
      </div>
      {runs.length > 0 ? (
        <ol className="cms-runs" aria-label="예약 실행 기록">
          {runs.map((run) => (
            <li key={run.id}>
              <div>
                {run.title}
                <span className="app-sub">{showTime(run.at)} 실행 · {showTime(run.runAt)} 예약</span>
              </div>
              <Chip size="sm" color={runResults[run.result].color}>{runResults[run.result].label}</Chip>
            </li>
          ))}
        </ol>
      ) : <p className="app-note">예약한 시각이 되면 실행 결과가 여기에 남습니다.</p>}
    </section>
  );
}
