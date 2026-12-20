export type ProjectCriteria = { keyword: string; team: string; statuses: string[] };

export const defaultCriteria: ProjectCriteria = { keyword: "", team: "all", statuses: [] };

export const teamOptions = [
  { value: "all", label: "전체 팀" },
  { value: "product", label: "프로덕트 디자인" },
  { value: "platform", label: "플랫폼 개발" },
  { value: "brand", label: "브랜드 디자인" },
];

export const statusOptions = [
  { value: "ready", label: "준비 중" },
  { value: "active", label: "진행 중" },
  { value: "review", label: "검토 중" },
  { value: "done", label: "완료" },
];

export const projects = [
  { id: "PRJ-001", name: "디자인 시스템 v2", team: "product", status: "active" },
  { id: "PRJ-002", name: "모바일 앱 온보딩", team: "product", status: "review" },
  { id: "PRJ-003", name: "파트너 포털", team: "platform", status: "active" },
  { id: "PRJ-004", name: "결제 흐름 개선", team: "platform", status: "done" },
  { id: "PRJ-005", name: "브랜드 가이드 정비", team: "brand", status: "ready" },
  { id: "PRJ-006", name: "고객 상담 자동화", team: "platform", status: "review" },
];

export const members = [
  { id: "m1", name: "김민수", email: "minsu@example.com", team: "product" },
  { id: "m2", name: "이서연", email: "seoyeon@example.com", team: "platform" },
  { id: "m3", name: "박지훈", email: "jihoon@example.com", team: "platform" },
  { id: "m4", name: "최유진", email: "yujin@example.com", team: "brand" },
];

export const optionLabel = (
  options: readonly { value: string; label: string }[],
  value: string
) => options.find((option) => option.value === value)?.label ?? value;

export const sameCriteria = (a: ProjectCriteria, b: ProjectCriteria) =>
  a.keyword === b.keyword &&
  a.team === b.team &&
  a.statuses.length === b.statuses.length &&
  a.statuses.every((status) => b.statuses.includes(status));

export function filterProjects(criteria: ProjectCriteria) {
  const keyword = criteria.keyword.toLocaleLowerCase();
  return projects.filter(
    (project) =>
      (!keyword ||
        `${project.name} ${project.id}`.toLocaleLowerCase().includes(keyword)) &&
      (criteria.team === "all" || project.team === criteria.team) &&
      (!criteria.statuses.length || criteria.statuses.includes(project.status))
  );
}
