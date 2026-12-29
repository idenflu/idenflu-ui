import { dateOf } from "../shared/format";
import { Rejection, respond } from "../shared/server";
import { members as sampleMembers, organizations as sampleOrganizations, type Member, type Organization, type Status } from "./data";

export type Directory = { organizations: Organization[]; members: Member[] };
export type MemberInput = Pick<Member, "name" | "email" | "organization" | "role" | "workplace" | "phone">;
/** 여러 명에게 한 번에 정할 수 있는 항목입니다. 키가 없는 항목은 바꾸지 않습니다. */
export type BulkChanges = Partial<Pick<Member, "organization" | "role" | "workplace">>;

/**
 * 화면이 사용하는 요청 목록입니다. 저장 요청은 바뀐 뒤의 전체 자료를 반환해 목록과 조직별 인원이
 * 항상 같은 시점을 보여 줍니다. 자료가 많은 서비스라면 바뀐 행만 반환하고 화면에서 합치세요.
 */
export function createMembersApi(empty: boolean) {
  let organizations: Organization[] = structuredClone(empty ? sampleOrganizations.slice(0, 1) : sampleOrganizations);
  let members: Member[] = empty ? [] : structuredClone(sampleMembers);
  let sequence = 2000;
  const directory = (): Directory => ({ organizations, members });
  const nextId = (prefix: string) => `${prefix}-${(sequence += 1)}`;

  const checkEmail = (email: string, id?: string) => {
    if (members.some((member) => member.id !== id && member.email.toLowerCase() === email.toLowerCase()))
      throw new Rejection("이미 등록된 이메일입니다.", "email");
  };
  const checkOrganizationName = (name: string, parent: string | null, id?: string) => {
    if (organizations.some((item) => item.id !== id && item.parent === parent && item.name === name))
      throw new Rejection("같은 상위 조직에 이미 있는 이름입니다.", "name");
  };
  // 마지막 관리자를 잃으면 아무도 권한을 되돌릴 수 없습니다.
  const keepOwner = (next: Member[]) => {
    if (members.length && !next.some((member) => member.role === "owner" && member.status === "active"))
      throw new Rejection("이용 중인 전체 관리자가 한 명 이상 있어야 합니다.");
    members = next;
  };

  return {
    directory: (signal: AbortSignal) => respond("read", directory, signal),

    invite: (input: MemberInput) => respond("write", () => {
      checkEmail(input.email);
      members = [{ ...input, id: nextId("M"), status: "invited", joinedAt: dateOf(new Date()), lastSeenAt: null }, ...members];
      return directory();
    }),

    update: (id: string, input: MemberInput) => respond("write", () => {
      checkEmail(input.email, id);
      keepOwner(members.map((member) => (member.id === id ? { ...member, ...input } : member)));
      return directory();
    }),

    move: (ids: readonly string[], organization: string) => respond("write", () => {
      members = members.map((member) => (ids.includes(member.id) ? { ...member, organization } : member));
      return directory();
    }),

    /** 한 명이라도 규칙에 어긋나면 아무도 바꾸지 않습니다. 같은 요청을 다시 보내도 결과가 같습니다. */
    updateMany: (ids: readonly string[], changes: BulkChanges) => respond("write", () => {
      if (changes.organization && !organizations.some((item) => item.id === changes.organization))
        throw new Rejection("고른 조직이 없습니다. 다른 조직을 골라주세요.");
      keepOwner(members.map((member) => (ids.includes(member.id) ? { ...member, ...changes } : member)));
      return directory();
    }),

    setStatus: (ids: readonly string[], status: Status) => respond("write", () => {
      keepOwner(members.map((member) => (ids.includes(member.id) ? { ...member, status } : member)));
      return directory();
    }),

    saveOrganization: (id: string | null, name: string, parent: string | null) => respond("write", () => {
      checkOrganizationName(name, parent, id ?? undefined);
      organizations = id
        ? organizations.map((item) => (item.id === id ? { ...item, name } : item))
        : [...organizations, { id: nextId("ORG"), name, parent }];
      return directory();
    }),

    removeOrganization: (id: string) => respond("write", () => {
      if (organizations.some((item) => item.parent === id) || members.some((member) => member.organization === id))
        throw new Rejection("하위 조직이나 구성원이 있는 조직은 삭제할 수 없습니다.");
      organizations = organizations.filter((item) => item.id !== id);
      return directory();
    }),
  };
}

export type MembersApi = ReturnType<typeof createMembersApi>;
