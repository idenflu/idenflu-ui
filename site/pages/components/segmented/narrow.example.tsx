import { Segmented } from "@idenflu/idf-ui-react";

const statuses = [
  { value: "all", label: "전체" },
  { value: "approved", label: "승인 완료" },
  { value: "waiting", label: "검토 대기" },
  { value: "rejected", label: "반려됨" },
  { value: "held", label: "보류 처리" },
  { value: "expired", label: "만료됨" },
];

export function SegmentedNarrowExample() {
  return <Segmented label="처리 상태" options={statuses} />;
}
