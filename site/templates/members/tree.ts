import type { Organization } from "./data";

export type OrganizationRow = Organization & { depth: number };

/** 상위 조직 바로 아래에 하위 조직이 오도록 늘어놓습니다. */
export function flatten(organizations: readonly Organization[], parent: string | null = null, depth = 0): OrganizationRow[] {
  return organizations.filter((item) => item.parent === parent)
    .flatMap((item) => [{ ...item, depth }, ...flatten(organizations, item.id, depth + 1)]);
}

/** 상위 조직도 고를 수 있어야 하므로 Select 항목으로 만들고, 이름이 같은 조직은 상위 경로로 구분합니다. */
export function toChoices(organizations: readonly Organization[]) {
  return flatten(organizations).map(({ id, name, parent }) => ({
    value: id, label: name, ...(parent && { description: pathOf(organizations, parent).join(" / ") }),
  }));
}

/** 자기 자신과 모든 하위 조직의 ID입니다. */
export function withDescendants(organizations: readonly Organization[], id: string): string[] {
  return [id, ...organizations.filter((item) => item.parent === id).flatMap((item) => withDescendants(organizations, item.id))];
}

/** 최상위부터 이 조직까지의 이름입니다. */
export function pathOf(organizations: readonly Organization[], id: string): string[] {
  const found = organizations.find((item) => item.id === id);
  return found ? [...(found.parent ? pathOf(organizations, found.parent) : []), found.name] : [];
}
