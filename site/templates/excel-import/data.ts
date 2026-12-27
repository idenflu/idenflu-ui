export type FieldId = "assetNo" | "name" | "category" | "department" | "acquiredOn" | "price" | "memo";
/** 파일에서 읽은 값과 화면에서 고친 값은 모두 문자열입니다. */
export type Values = Record<FieldId, string>;
export type Asset = Values & { registeredAt: string };
export type Issue = { field: FieldId; message: string };

/** aliases는 열 제목이 같으면 자동으로 연결할 이름입니다. */
export const fields: readonly { id: FieldId; label: string; required: boolean; aliases: readonly string[] }[] = [
  { id: "assetNo", label: "자산번호", required: true, aliases: ["관리번호", "자산코드"] },
  { id: "name", label: "자산명", required: true, aliases: ["품명", "이름"] },
  { id: "category", label: "분류", required: true, aliases: ["구분", "종류"] },
  { id: "department", label: "관리 부서", required: true, aliases: ["부서"] },
  { id: "acquiredOn", label: "취득일", required: true, aliases: ["구입일", "구매일"] },
  { id: "price", label: "취득가", required: true, aliases: ["구입금액", "금액"] },
  { id: "memo", label: "비고", required: false, aliases: ["메모"] },
];
export const labelOf = (id: FieldId) => fields.find((field) => field.id === id)!.label;

export const categories = ["노트북", "모니터", "가구", "차량"];
export const departments = ["경영지원실", "플랫폼팀", "디자인팀", "영업팀"];

export const assets: Asset[] = [
  { assetNo: "IT-2026-012", name: "14인치 노트북", category: "노트북", department: "플랫폼팀", acquiredOn: "2026-03-09", price: "2190000", memo: "", registeredAt: "2026-03-10 09:42" },
  { assetNo: "IT-2026-013", name: "27인치 모니터", category: "모니터", department: "디자인팀", acquiredOn: "2026-03-09", price: "640000", memo: "", registeredAt: "2026-03-10 09:42" },
  { assetNo: "FN-2025-027", name: "높이 조절 책상", category: "가구", department: "경영지원실", acquiredOn: "2025-08-18", price: "480000", memo: "3층 회의실", registeredAt: "2025-08-19 14:05" },
  { assetNo: "CA-2024-002", name: "업무용 승합차", category: "차량", department: "영업팀", acquiredOn: "2024-05-02", price: "38500000", memo: "", registeredAt: "2024-05-03 11:20" },
];
