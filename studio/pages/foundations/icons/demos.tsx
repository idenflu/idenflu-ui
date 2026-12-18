import * as React from "react";
import { Grid, Button, Icon, TextField } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { SaveIcon } from "@idenflu/idf-ui-react/icons";
import { IconExpansionDemos } from "./expansion-demos";
import { StatusIconDemos } from "./status-demos";
import { AccessIconDemos } from "./access-demos";
import { FacilityLogisticsIconDemos } from "./facility-logistics-demos";

export function IconDemos() {
  const [message, setMessage] = React.useState("");
  const [bookmarked, setBookmarked] = React.useState(false);
  return (
    <>
      <Section
        title="아이콘 사용 예시"
        description="아이콘은 텍스트의 의미를 보조하고, 아이콘만 있는 버튼에는 접근 가능한 이름을 제공합니다."
      >
        <Grid
          columns={{ base: 1, sm: 2 }}
          rowGap={6}
          columnGap={8}
          alignItems="start"
          className="react-studio-field-grid"
        >
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">텍스트와 함께</h3>
            <div className="react-studio-row">
              <Button onClick={() => setMessage("저장을 선택했습니다.")}>
                <Icon name="save" />
                저장
              </Button>
              <Button
                variant="outline"
                onClick={() => setMessage("다운로드를 선택했습니다.")}
              >
                <Icon name="download" />
                다운로드
              </Button>
              <Button
                variant="outline"
                onClick={() => setMessage("Excel 내보내기를 선택했습니다.")}
              >
                <Icon name="excel" />
                Excel 내보내기
              </Button>
            </div>
          </div>
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">아이콘 버튼</h3>
            <div className="react-studio-row">
              <Button
                iconOnly
                variant="outline"
                aria-label="알림"
                onClick={() => setMessage("알림을 선택했습니다.")}
              >
                <Icon name="bell" />
              </Button>
              <Button
                iconOnly
                variant="outline"
                aria-label="설정"
                onClick={() => setMessage("설정을 선택했습니다.")}
              >
                <Icon name="settings" />
              </Button>
            </div>
          </div>
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">입력 필드</h3>
            <TextField
              label="프로젝트 검색"
              type="search"
              placeholder="프로젝트 검색"
              prefix={<Icon name="search" />}
              prefixDecorative
            />
          </div>
          <div className="react-studio-example">
            <h3 className="react-studio-example-title">선택 상태</h3>
            <Button
              variant="outline"
              aria-label="북마크"
              aria-pressed={bookmarked}
              onClick={() => setBookmarked((value) => !value)}
            >
              <Icon name="bookmark" />
              {bookmarked ? "북마크됨" : "북마크 추가"}
            </Button>
          </div>
        </Grid>
        <p role="status" className="component-helper">
          {message}
        </p>
      </Section>
      <Section
        title="두 가지 아이콘 사용법"
        description="name으로 선택하거나 개별 컴포넌트를 직접 가져올 수 있습니다."
      >
        <div className="react-studio-row">
          <span>
            <Icon name="save" /> &lt;Icon name="save" /&gt;
          </span>
          <span>
            <SaveIcon /> &lt;SaveIcon /&gt;
          </span>
        </div>
      </Section>
      <FacilityLogisticsIconDemos />
      <IconExpansionDemos />
      <StatusIconDemos />
      <AccessIconDemos />
    </>
  );
}
