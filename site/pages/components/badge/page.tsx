import { Badge, Icon } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import { APIReference } from "./api-reference";
import { StatusBadge } from "../../../status-definitions";
import { BadgeSizeDemos } from "./size-demo";

export function BadgeDemos() {
  return (
    <>
      <Section
        title="상태 배지"
        description="작업 상태를 색상과 짧은 문구로 함께 전달합니다."
      >
        <div className="site-row" role="group" aria-label="상태별 배지">
          <StatusBadge status="pending" />
          <StatusBadge status="progress" />
          <StatusBadge status="success" />
          <StatusBadge status="warning" />
          <StatusBadge status="error" />
        </div>
        <p className="site-caption">
          배지는 상태를 안내하는 표시입니다. 선택하거나 필터링할 때는 칩을
          사용합니다.
        </p>
      </Section>
      <Section
        title="반전 배지"
        description="상태색으로 배경을 채우고 글자색을 반전해 중요한 상태를 강조합니다."
      >
        <div
          className="site-row"
          role="group"
          aria-label="반전 상태별 배지"
        >
          <StatusBadge status="pending" variant="fill" />
          <StatusBadge status="progress" variant="fill" />
          <StatusBadge status="success" variant="fill" />
          <StatusBadge status="warning" variant="fill" />
          <StatusBadge status="error" variant="fill" />
        </div>
        <div
          className="site-row"
          role="group"
          aria-label="아이콘 반전 배지"
        >
          <StatusBadge status="success" variant="fill" />
          <StatusBadge status="error" variant="fill">
            점검 필요
          </StatusBadge>
        </div>
        <p className="site-caption">
          <code>variant="fill"</code>로 반전 스타일을 사용합니다. 기본값인{" "}
          <code>variant="default"</code>는 연한 배경을 표시합니다. 색상은{" "}
          <code>color</code>로 지정합니다.
        </p>
      </Section>
      <BadgeSizeDemos />
      <Section
        id="workflow-status-badges"
        title="업무 상태 배지"
        description="진행 상태와 주의·오류를 구분합니다. 검토 중은 진행 상태로, 검토가 필요한 조건은 주의 상태로 표시합니다. 같은 기준을 데이터그리드 셀에도 적용합니다."
      >
        <div
          className="site-row"
          role="group"
          aria-label="업무 상태별 배지"
        >
          <StatusBadge status="review" />
          <StatusBadge status="paused" />
          <StatusBadge status="inactive" />
          <StatusBadge status="blocked" />
          <StatusBadge status="blocked" variant="fill" />
        </div>
        <p className="site-caption">
          기본과 반전 스타일 모두 같은 상태 아이콘을 사용합니다.
        </p>
      </Section>
      <Section
        title="카테고리와 아이콘 배지"
        description="상품 정보나 예약 상태를 관련 텍스트 옆에 표시합니다."
      >
        <div className="site-row">
          <span>여름 셔츠</span>
          <Badge color="primary">NEW</Badge>
          <Badge color="success" shape="pill">
            무료배송
          </Badge>
          <Badge color="primary">
            <Icon name="calendar" />
            예약됨
          </Badge>
        </div>
      </Section>
      <APIReference />
    </>
  );
}
