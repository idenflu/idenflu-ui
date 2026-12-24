import { DescriptionList, DescriptionListItem } from "@idenflu/idf-ui-react";

export function ProjectSettingsExample() {
  return (
    <DescriptionList labelPosition="left" aria-label="프로젝트 정보">
      <DescriptionListItem label="프로젝트">디자인 시스템 고도화</DescriptionListItem>
      <DescriptionListItem label="공유 범위">초대한 팀원만</DescriptionListItem>
      <DescriptionListItem label="최근 수정한 사람과 시각">박하늘, 2026.12.24 15:30</DescriptionListItem>
      <DescriptionListItem label="저장 위치">
        /shared/product-design/2026/design-system/component-guidelines
      </DescriptionListItem>
    </DescriptionList>
  );
}
