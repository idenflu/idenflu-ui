import * as React from "react";
import { Grid, Button, Segmented, TextField } from "@idenflu/idf-ui-react";
import { Icon } from "@idenflu/idf-ui-react/icons/dynamic";
import { iconNames } from "@idenflu/idf-ui-react/icons/names";
import { Section } from "../../../components/Section";
import { ChartGanttIcon, KanbanIcon, ListIcon, CompareIcon, SaveIcon, DownloadIcon, ExcelIcon, BellIcon, SettingsIcon, SearchIcon, BookmarkFillIcon, BookmarkIcon } from "@idenflu/idf-ui-react/icons";
import { IconExpansionDemos } from "./expansion-demos";
import { StatusIconDemos } from "./status-demos";
import { AccessIconDemos } from "./access-demos";
import { FacilityLogisticsIconDemos } from "./facility-logistics-demos";
import { FillIconDemos } from "./fill-demos";

export function IconDemos() {
  const [view, setView] = React.useState("gantt");
  const [comparing, setComparing] = React.useState(false);
  const [input, setInput] = React.useState("save");
  const name = iconNames.find(item => item === input.trim().toLowerCase()) ?? "folder";
  const [message, setMessage] = React.useState("");
  const [bookmarked, setBookmarked] = React.useState(false);
  return (
    <>
      <Section
        title="아이콘 사용 예시"
        description="아이콘은 텍스트의 의미를 보조하고, 아이콘만 있는 버튼에는 접근 가능한 이름을 제공합니다."
      >
        <Grid
          container
          columns={{ xs: 1, sm: 2 }}
          rowGap={24}
          columnGap={32}
          alignItems="start"
          className="site-field-grid"
        >
          <div className="site-example">
            <h3 className="site-example-title">텍스트와 함께</h3>
            <div className="site-row">
              <Button onClick={() => setMessage("저장을 선택했습니다.")}>
                <SaveIcon />
                저장
              </Button>
              <Button
                variant="outline"
                onClick={() => setMessage("다운로드를 선택했습니다.")}
              >
                <DownloadIcon />
                다운로드
              </Button>
              <Button
                variant="outline"
                onClick={() => setMessage("Excel 내보내기를 선택했습니다.")}
              >
                <ExcelIcon />
                Excel 내보내기
              </Button>
            </div>
          </div>
          <div className="site-example">
            <h3 className="site-example-title">아이콘 버튼</h3>
            <div className="site-row">
              <Button
                iconOnly
                variant="outline"
                aria-label="알림"
                onClick={() => setMessage("알림을 선택했습니다.")}
              >
                <BellIcon />
              </Button>
              <Button
                iconOnly
                variant="outline"
                aria-label="설정"
                onClick={() => setMessage("설정을 선택했습니다.")}
              >
                <SettingsIcon />
              </Button>
            </div>
          </div>
          <div className="site-example">
            <h3 className="site-example-title">입력 필드</h3>
            <TextField
              label="프로젝트 검색"
              type="search"
              placeholder="프로젝트 검색"
              prefix={<SearchIcon />}
              prefixDecorative
            />
          </div>
          <div className="site-example">
            <h3 className="site-example-title">선택 상태</h3>
            {/* A toggle keeps its label; aria-pressed and the Fill icon show the state. */}
            <Button
              variant="outline"
              color="secondary"
              aria-pressed={bookmarked}
              onClick={() => setBookmarked((value) => !value)}
            >
              {bookmarked ? <BookmarkFillIcon /> : <BookmarkIcon />}
              북마크
            </Button>
          </div>
          <div className="site-example">
            <h3 className="site-example-title">프로젝트 보기</h3>
            <Segmented
              label="프로젝트 보기"
              value={view}
              onValueChange={setView}
              options={[
                { value: "gantt", label: <><ChartGanttIcon /> 간트</> },
                { value: "board", label: <><KanbanIcon /> 보드</> },
                { value: "list", label: <><ListIcon /> 목록</> },
              ]}
            />
            <p className="site-caption" role="status">
              {{ gantt: "일정 · 7월 1일~7일", board: "진행 중 · 3건", list: "전체 작업 · 8건" }[view]}
            </p>
          </div>
          <div className="site-example">
            <h3 className="site-example-title">사용자 권한</h3>
            <Button variant="outline" aria-expanded={comparing} onClick={() => setComparing(!comparing)}>
              <CompareIcon /> {comparing ? "역할 비교 닫기" : "역할 비교"}
            </Button>
            {comparing && <p className="site-caption">조회자는 문서를 읽을 수 있고, 편집자는 수정과 저장도 할 수 있습니다.</p>}
          </div>
        </Grid>
        <p role="status" className="component-helper">
          {message}
        </p>
      </Section>
      <Section
        title="두 가지 아이콘 사용법"
        description="아이콘이 정해져 있으면 개별 컴포넌트를 가져오고, 이름을 실행 중에 고를 때만 /icons/dynamic의 Icon을 사용합니다."
      >
        <div className="site-row">
          <span><SaveIcon /> <code>{'<SaveIcon />'}</code></span>
          <TextField
            label="아이콘 영문 이름"
            value={input}
            onChange={event => setInput(event.target.value)}
            helperText="목록에 없는 이름은 folder로 표시합니다."
          />
          <span role="status" aria-label="선택한 아이콘">
            <Icon name={name} /> <code>{'<Icon name={name} />'}</code> · {name}
          </span>
        </div>
      </Section>
      <FillIconDemos />
      <FacilityLogisticsIconDemos />
      <IconExpansionDemos />
      <StatusIconDemos />
      <AccessIconDemos />
    </>
  );
}
