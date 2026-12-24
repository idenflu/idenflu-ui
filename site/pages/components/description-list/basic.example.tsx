import { Chip, DescriptionList, DescriptionListItem } from "@idenflu/idf-ui-react";

export function EquipmentSummaryExample() {
  return (
    <DescriptionList aria-label="장비 정보">
      <DescriptionListItem label="장비명">A동 2층 컨베이어</DescriptionListItem>
      <DescriptionListItem label="상태">
        <Chip color="success">정상 가동</Chip>
      </DescriptionListItem>
      <DescriptionListItem label="담당자">김민지</DescriptionListItem>
      <DescriptionListItem label="다음 점검일">2027.01.15</DescriptionListItem>
    </DescriptionList>
  );
}
