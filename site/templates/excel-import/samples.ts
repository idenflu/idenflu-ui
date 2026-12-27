import { createDataGridXlsx } from "@idenflu/idf-ui-react";
import { fields } from "./data";

type Row = readonly (string | number)[];
/** 첫 행을 포함한 모든 행을 그대로 담은 .xlsx를 만듭니다. */
const workbook = ([first, ...rows]: readonly Row[]) => createDataGridXlsx({
  rows, sheetName: "자산", columns: first.map((header, index) => ({ header: String(header), accessor: (row: Row) => row[index] })),
});

export const samples = [
  {
    label: "정상 샘플", name: "자산-정상.xlsx",
    create: () => workbook([
      fields.map((field) => field.label),
      ["IT-2026-051", "16인치 노트북", "노트북", "플랫폼팀", "2026-12-01", 2890000, ""],
      ["IT-2026-052", "32인치 모니터", "모니터", "디자인팀", "2026-12-01", 890000, "색 보정 지원"],
      ["FN-2026-014", "메시 의자", "가구", "경영지원실", "2026-12-08", 285000, ""],
      ["CA-2026-003", "전기 승용차", "차량", "영업팀", "2026-12-15", 46900000, "본사 지하 주차장"],
    ]),
  },
  {
    // 표 위에 제목이 있고 열 이름과 순서가 다릅니다. ‘사용처’는 직접 연결해야 합니다.
    label: "오류가 섞인 샘플", name: "자산-혼합.xlsx",
    create: () => workbook([
      ["2026년 4분기 취득 자산", "", "", "", "", "", "", ""],
      ["관리번호", "품명", "사용처", "구분", "구입일", "구입금액", "구매처", "비고"],
      ["IT-2026-041", "14인치 노트북", "플랫폼팀", "노트북", "2026-10-06", 2190000, "바른전자", ""],
      ["IT-2026-042", "", "디자인팀", "모니터", "2026-10-06", 640000, "바른전자", ""],
      ["IT-2026-043", "13인치 노트북", "영업팀", "랩탑", "2026-10-12", 1740000, "바른전자", "외근용"],
      ["FN-2026-008", "4인용 회의 테이블", "경영지원실", "가구", "2026-11-31", 720000, "온가구", ""],
      ["IT-2026-041", "27인치 모니터", "플랫폼팀", "모니터", "2026. 11. 3.", "1,290,000원", "바른전자", ""],
      ["IT-2026-012", "휴대용 모니터", "영업팀", "모니터", "2026-11-17", 310000, "바른전자", ""],
      ["FN-2026-009", "이동식 서랍장", "디자인팀", "가구", "2026-12-02", 158000, "온가구", ""],
      ["CA-2026-002", "소형 화물차", "영업팀", "차량", "2026-12-10", 21400000, "", "정기 점검 6월"],
    ]),
  },
];

export function download(name: string, bytes: Uint8Array) {
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
