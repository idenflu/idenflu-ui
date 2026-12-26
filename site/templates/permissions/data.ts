export type Action = "view" | "edit" | "approve" | "export";
export type Menu = { id: string; name: string; group: string; actions: readonly Action[] };
/** 메뉴와 동작을 '메뉴:동작'으로 적습니다. 예: orders:edit */
export type Permission = `${string}:${Action}`;
export type Role = { id: string; name: string; description: string; system?: boolean; permissions: Permission[] };
export type User = { id: string; name: string; team: string; role: string };
export type Log = { id: string; at: string; actor: string; role: string; detail: string };

export const actions: Record<Action, string> = { view: "조회", edit: "수정", approve: "승인", export: "내려받기" };

export const menus: Menu[] = [
  { id: "orders", name: "주문", group: "판매", actions: ["view", "edit", "approve", "export"] },
  { id: "refunds", name: "환불", group: "판매", actions: ["view", "edit", "approve"] },
  { id: "customers", name: "고객", group: "판매", actions: ["view", "edit", "export"] },
  { id: "products", name: "상품", group: "운영", actions: ["view", "edit", "approve"] },
  { id: "stock", name: "재고", group: "운영", actions: ["view", "edit", "export"] },
  { id: "notices", name: "공지", group: "운영", actions: ["view", "edit"] },
  { id: "settlement", name: "정산", group: "재무", actions: ["view", "approve", "export"] },
  { id: "invoices", name: "세금계산서", group: "재무", actions: ["view", "edit", "export"] },
  { id: "members", name: "구성원", group: "설정", actions: ["view", "edit"] },
  { id: "audit", name: "접속 기록", group: "설정", actions: ["view", "export"] },
];

export const everyPermission = menus.flatMap((menu) => menu.actions.map((action): Permission => `${menu.id}:${action}`));

export const roles: Role[] = [
  { id: "admin", name: "전체 관리자", description: "모든 메뉴와 설정을 관리합니다.", system: true, permissions: everyPermission },
  {
    id: "operator", name: "운영 담당자", description: "주문과 상품, 재고를 처리합니다.",
    permissions: ["orders:view", "orders:edit", "refunds:view", "refunds:edit", "customers:view", "products:view", "products:edit", "stock:view", "stock:edit", "notices:view", "notices:edit"],
  },
  {
    id: "finance", name: "재무 담당자", description: "정산을 승인하고 세금계산서를 발행합니다.",
    permissions: ["orders:view", "orders:export", "refunds:view", "refunds:approve", "settlement:view", "settlement:approve", "settlement:export", "invoices:view", "invoices:edit", "invoices:export"],
  },
  { id: "support", name: "고객 상담", description: "고객 문의에 필요한 주문과 환불을 확인합니다.", permissions: ["orders:view", "refunds:view", "refunds:edit", "customers:view", "customers:edit", "notices:view"] },
  { id: "auditor", name: "외부 감사", description: "감사 기간에 기록을 조회합니다.", permissions: ["settlement:view", "invoices:view", "audit:view"] },
];

const people: [string, string, string][] = [
  ["김서연", "경영지원실", "admin"], ["이도현", "플랫폼팀", "admin"], ["박하은", "운영팀", "operator"], ["최준서", "운영팀", "operator"],
  ["정유진", "운영팀", "operator"], ["강민재", "물류팀", "operator"], ["조수아", "물류팀", "operator"], ["윤지호", "재무팀", "finance"],
  ["장예은", "재무팀", "finance"], ["임건우", "상담팀", "support"], ["한소희", "상담팀", "support"], ["오태윤", "상담팀", "support"],
  ["서나연", "상담팀", "support"], ["신우진", "재무팀", "finance"],
];
export const users: User[] = people.map(([name, team, role], index) => ({ id: `U-${index + 1}`, name, team, role }));

export const logs: Log[] = [
  { id: "L-4", at: "2026-12-24 15:20", actor: "김서연", role: "재무 담당자", detail: "환불 승인 권한 추가" },
  { id: "L-3", at: "2026-12-19 10:04", actor: "이도현", role: "고객 상담", detail: "서나연 구성원 추가" },
  { id: "L-2", at: "2026-12-12 09:41", actor: "김서연", role: "외부 감사", detail: "역할 생성" },
  { id: "L-1", at: "2026-12-03 17:32", actor: "이도현", role: "운영 담당자", detail: "주문 내려받기 권한 해제" },
];
