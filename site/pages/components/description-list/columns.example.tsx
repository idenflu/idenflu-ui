import { DescriptionList, DescriptionListItem } from "@idenflu/idf-ui-react";

const memo = `부품 교체 후 30일 동안 진동 값을 매일 기록합니다.
기준을 넘으면 설비팀에 알립니다.`;

export function ContractDetailExample() {
  return (
    <DescriptionList columns={3} aria-label="계약 정보">
      <DescriptionListItem label="계약명" fullWidth>
        물류센터 컨베이어 정기 점검과 예비 부품 공급 계약
      </DescriptionListItem>
      <DescriptionListItem label="거래처">한빛물류</DescriptionListItem>
      <DescriptionListItem label="계약 금액">48,000,000원</DescriptionListItem>
      <DescriptionListItem label="계약 기간">2027.01.01 ~ 2027.12.31</DescriptionListItem>
      <DescriptionListItem label="담당자">이서준</DescriptionListItem>
      <DescriptionListItem label="결제 조건">분기 말 청구</DescriptionListItem>
      {/* 입력한 줄바꿈을 그대로 표시한다. */}
      <DescriptionListItem label="메모" fullWidth style={{ whiteSpace: "pre-line" }}>
        {memo}
      </DescriptionListItem>
    </DescriptionList>
  );
}
