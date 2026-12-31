import type { TemplateId } from "./catalog";

/** 템플릿 개요의 분류입니다. 순서대로 표시합니다. */
export const templateCategories = {
  overview: "현황과 관리",
  approval: "등록과 결재",
  process: "처리와 알림",
  find: "찾기와 분석",
  schedule: "일정과 예약",
} as const;
export type TemplateCategory = keyof typeof templateCategories;

/** 컴포넌트 이름과 문서 경로입니다. 템플릿이 쓰는 공개 패키지 기능만 적습니다. */
export const componentDocuments = {
  Alert: "components/alert",
  Avatar: "components/avatar",
  BarChart: "components/charts",
  Button: "components/buttons",
  Checkbox: "components/selection",
  DataGrid: "components/data-grid",
  DatePicker: "components/date-picker",
  DateRangePicker: "components/date-picker",
  DateTimePicker: "components/datetime-picker",
  DescriptionList: "components/description-list",
  Dialog: "components/dialog",
  Drawer: "components/drawer",
  DropdownMenu: "components/dropdown-menu",
  FileUpload: "components/file-upload",
  GanttChart: "components/gantt-chart",
  KanbanBoard: "components/kanban-board",
  LineChart: "components/charts",
  Sparkline: "components/charts",
  CircleProgress: "components/progress",
  MultiSelect: "components/select",
  NumberField: "components/number-fields",
  Progress: "components/progress",
  RadioGroup: "components/selection",
  RichTextEditor: "components/rich-text-editor",
  SearchSelect: "components/select",
  Segmented: "components/segmented",
  Select: "components/select",
  SelectableList: "components/list",
  Stepper: "components/stepper",
  Switch: "components/selection",
  Table: "components/table",
  Tabs: "components/tabs",
  TextArea: "components/text-fields",
  TextField: "components/text-fields",
  TimePicker: "components/time-picker",
  Timeline: "components/timeline",
  TreeGrid: "components/tree-grid",
} as const;
export type TemplateComponent = keyof typeof componentDocuments;

/** 개요 카드에 그리는 화면 구성입니다. */
export type TemplateScene = "chart" | "table" | "split" | "matrix" | "steps" | "document" | "feed" | "query" | "calendar" | "slots" | "builder" | "checklist" | "gantt" | "board" | "settings";

/** 주요 작업 하나를 구현한 곳입니다. files는 템플릿 폴더 안의 이름이며 첫 파일이 그 작업의 화면입니다. */
export type TemplateWork = { name: string; components: readonly TemplateComponent[]; files: readonly string[] };
export type TemplateGuide = { category: TemplateCategory; scene: TemplateScene; works: readonly TemplateWork[] };

const work = (name: string, components: readonly TemplateComponent[], ...files: string[]): TemplateWork => ({ name, components, files });

export const templateGuides: Record<TemplateId, TemplateGuide> = {
  dashboard: { category: "overview", scene: "chart", works: [
    work("기간별 지표와 추이", ["LineChart", "Sparkline", "DataGrid", "Segmented"], "Overview.tsx", "Sales.tsx", "api.ts"),
    work("지표 내역과 이전 기간 비교", ["Drawer", "DataGrid", "Segmented"], "MetricDrawer.tsx", "rules.ts", "api.ts"),
    work("매장 상세", ["BarChart", "Drawer"], "BranchDrawer.tsx"),
    work("요청 승인과 반려", ["Dialog", "TextArea"], "Tasks.tsx", "api.ts"),
  ] },
  members: { category: "overview", scene: "split", works: [
    work("조직도와 구성원 목록", ["DataGrid", "Button"], "Members.tsx", "OrganizationTree.tsx", "tree.ts"),
    work("여러 명의 정보 편집", ["Drawer", "Checkbox", "SearchSelect"], "BulkEdit.tsx", "api.ts"),
    work("초대와 정보 수정", ["Drawer", "SearchSelect"], "MemberForm.tsx", "api.ts"),
    work("조직 추가와 이름 변경", ["DropdownMenu", "Dialog"], "Organizations.tsx", "api.ts"),
  ] },
  orders: { category: "overview", scene: "table", works: [
    work("주문 목록과 출고", ["DataGrid", "Segmented"], "Orders.tsx", "rules.ts", "api.ts"),
    work("재고 확인과 입고", ["NumberField", "Dialog"], "Stock.tsx", "api.ts"),
    work("주문 상세와 취소", ["Drawer", "Select"], "OrderDrawer.tsx", "api.ts"),
    work("입출고 이력", ["DataGrid"], "History.tsx"),
  ] },
  permissions: { category: "overview", scene: "matrix", works: [
    work("메뉴별 권한 편집", ["Table", "Checkbox"], "PermissionTable.tsx", "rules.ts"),
    work("두 역할의 권한과 영향 비교", ["Drawer", "Select", "Table"], "RoleCompare.tsx", "Impact.tsx", "rules.ts"),
    work("역할 선택과 저장 전 확인", ["SelectableList", "Tabs"], "Roles.tsx", "api.ts"),
    work("구성원 배정", ["DataGrid", "MultiSelect"], "RoleMembers.tsx", "api.ts"),
    work("변경 이력", ["DataGrid"], "Logs.tsx"),
  ] },
  attendance: { category: "overview", scene: "matrix", works: [
    work("출퇴근 기록 바로잡기", ["TimePicker", "NumberField"], "RecordDialog.tsx", "Records.tsx", "api.ts"),
    work("교대근무 배정", ["Table", "Select"], "Shifts.tsx", "ShiftDialog.tsx", "rules.ts"),
    work("휴가 등록", ["DatePicker", "Select"], "LeaveDialog.tsx", "Leaves.tsx", "api.ts"),
    work("기간별 집계", ["DataGrid", "DateRangePicker"], "Summary.tsx", "rules.ts"),
  ] },
  contracts: { category: "approval", scene: "steps", works: [
    work("단계별 입력과 오류 요약", ["Stepper"], "ContractEditor.tsx", "rules.ts"),
    work("기본 정보, 품목과 첨부", ["SearchSelect", "NumberField", "FileUpload"], "steps.tsx", "rules.ts"),
    work("계약 목록과 초안 자동 저장", ["DataGrid"], "ContractList.tsx", "ContractEditor.tsx", "api.ts"),
    work("동시 수정 비교와 저장", ["Drawer", "RadioGroup"], "ConflictDrawer.tsx", "api.ts"),
  ] },
  approvals: { category: "approval", scene: "document", works: [
    work("결재함", ["Segmented"], "DocumentList.tsx", "api.ts"),
    work("순차·병렬 결재선과 상신", ["DateRangePicker", "RadioGroup", "Select"], "DocumentEditor.tsx", "rules.ts", "api.ts"),
    work("승인과 반려, 전결·대결과 회수", ["DescriptionList", "Dialog"], "DocumentDetail.tsx", "rules.ts", "api.ts"),
  ] },
  "excel-import": { category: "approval", scene: "steps", works: [
    work("파일 읽기", ["FileUpload"], "FileStep.tsx", "xlsx.ts"),
    work("열 연결", ["Select"], "MappingStep.tsx", "rules.ts"),
    work("잘못된 행 고치기", ["DataGrid", "Dialog"], "ReviewStep.tsx", "RowDialog.tsx", "rules.ts"),
    work("한 번에 등록", ["Stepper"], "Import.tsx", "api.ts"),
  ] },
  quotes: { category: "approval", scene: "document", works: [
    work("품목과 금액 입력", ["NumberField", "SearchSelect"], "QuoteEditor.tsx", "rules.ts"),
    work("견적서 확인, 발행과 인쇄", [], "QuoteSheet.tsx", "api.ts"),
    work("견적 목록", ["Segmented"], "QuoteList.tsx", "api.ts"),
    work("거래처 관리", ["Dialog", "TextField"], "Customers.tsx", "api.ts"),
  ] },
  jobs: { category: "process", scene: "feed", works: [
    work("거래처를 골라 작업 시작", ["DataGrid", "Dialog"], "Customers.tsx", "api.ts"),
    work("응답이 끊긴 발송의 접수 확인", ["Alert", "Button"], "PendingRequest.tsx", "App.tsx", "api.ts"),
    work("진행률과 취소", ["Progress", "Segmented"], "JobProgress.tsx", "JobList.tsx", "api.ts"),
    work("실패한 곳만 다시 시도", ["DataGrid"], "JobDetail.tsx", "EmailDialog.tsx", "api.ts"),
  ] },
  notifications: { category: "process", scene: "feed", works: [
    work("알림 모아 보기와 읽음 표시", ["Segmented", "Switch"], "Inbox.tsx", "api.ts"),
    work("관련 업무 열기", ["DataGrid"], "WorkList.tsx", "route.ts"),
    work("업무 처리", ["DescriptionList", "TextArea"], "WorkDetail.tsx", "api.ts"),
  ] },
  support: { category: "process", scene: "split", works: [
    work("상담 찾기와 처리 기한 확인", ["Segmented", "TextField", "Select"], "TicketList.tsx", "rules.ts", "api.ts"),
    work("답변 예문과 상담별 내부 메모", ["DescriptionList", "TextArea", "DropdownMenu"], "TicketDetail.tsx", "data.ts", "App.tsx", "api.ts"),
    work("담당자 이관", ["Dialog", "Select"], "TransferDialog.tsx", "api.ts"),
  ] },
  inspections: { category: "process", scene: "checklist", works: [
    work("항목별 판정", ["RadioGroup", "TextArea"], "Checklist.tsx", "rules.ts"),
    work("부적합 사진", ["FileUpload", "Dialog"], "Photos.tsx"),
    work("시정 조치와 재검사", ["DatePicker", "Select"], "ActionDialog.tsx", "ActionList.tsx", "api.ts"),
  ] },
  "advanced-search": { category: "find", scene: "query", works: [
    work("조건 그룹 만들기", ["Segmented"], "ConditionForm.tsx", "query.ts"),
    work("항목별 조건 입력", ["MultiSelect", "DateRangePicker"], "ConditionRow.tsx", "query.ts"),
    work("결과 정렬과 페이지 이동", ["DataGrid"], "Results.tsx", "Search.tsx", "api.ts"),
    work("문의 상세와 목록 복귀", ["DescriptionList"], "Detail.tsx", "Search.tsx", "api.ts"),
    work("조건 저장과 불러오기", ["Dialog", "Drawer"], "SaveDialog.tsx", "SavedDrawer.tsx", "storage.ts"),
  ] },
  surveys: { category: "find", scene: "builder", works: [
    work("문항과 조건부 질문 편집", ["Switch", "Select"], "QuestionCard.tsx", "SurveyEditor.tsx", "rules.ts"),
    work("응답하기", ["RadioGroup", "Checkbox"], "ResponseForm.tsx", "rules.ts", "api.ts"),
    work("문항별 결과", ["Progress", "BarChart"], "Results.tsx", "api.ts"),
  ] },
  calendar: { category: "schedule", scene: "calendar", works: [
    work("월간 보기", [], "MonthView.tsx", "drag.ts"),
    work("주간·일간 시간표", [], "TimeGrid.tsx", "dates.ts"),
    work("일정 등록과 회의실 겹침 확인", ["TimePicker", "Dialog"], "EventDialog.tsx", "rules.ts", "api.ts"),
    work("날짜 이동", ["DatePicker"], "App.tsx"),
    work("메뉴로 옮기기", ["DropdownMenu"], "EventList.tsx"),
  ] },
  reservations: { category: "schedule", scene: "slots", works: [
    work("날짜와 조건으로 찾기", ["DatePicker", "Select"], "App.tsx", "rules.ts"),
    work("시설별 빈 시간", [], "Board.tsx", "rules.ts"),
    work("예약과 겹침 해결", ["Dialog", "NumberField"], "ReservationDialog.tsx", "api.ts"),
    work("예약 상세와 취소", ["DescriptionList"], "DetailDialog.tsx", "Mine.tsx", "api.ts"),
  ] },
  settlement: { category: "process", scene: "table", works: [
    work("원장과 입금 대사", ["DataGrid", "CircleProgress", "Select", "Segmented"], "Reconcile.tsx", "rules.ts", "api.ts"),
    work("차액 확인과 조정", ["Drawer", "NumberField", "Select"], "MatchDrawer.tsx", "rules.ts", "api.ts"),
    work("미해결 거래와 기간 마감", ["Dialog", "DataGrid"], "Reconcile.tsx", "Closings.tsx", "api.ts"),
  ] },
  sales: { category: "process", scene: "board", works: [
    work("영업 단계와 담당자 변경", ["KanbanBoard", "Select"], "Pipeline.tsx", "rules.ts", "api.ts"),
    work("기회 등록과 상세 조회", ["Drawer", "NumberField", "Dialog"], "DealDrawer.tsx", "Dialogs.tsx", "FormDialog.tsx", "api.ts"),
    work("고객별 활동과 후속 일정", ["Timeline", "DatePicker"], "Customers.tsx", "CustomerSummary.tsx", "NextActivity.tsx", "Dialogs.tsx", "api.ts"),
  ] },
  budget: { category: "find", scene: "matrix", works: [
    work("조직별 예산과 집행률", ["TreeGrid", "Segmented"], "Plan.tsx", "UnitDetail.tsx", "rules.ts"),
    work("하위 조직에 예산 배분", ["Drawer", "NumberField"], "AllocateDrawer.tsx", "rules.ts", "api.ts"),
    work("팀별 집행 등록", ["Dialog", "DatePicker", "NumberField"], "ExpenseDialog.tsx", "api.ts"),
    work("배분과 집행 이력", ["DataGrid"], "History.tsx", "api.ts"),
  ] },
  cms: { category: "approval", scene: "document", works: [
    work("글 작성과 이미지 첨부", ["RichTextEditor", "TextField"], "PostEditor.tsx", "picture.ts", "api.ts"),
    work("독자 화면 미리보기", ["Segmented"], "ReaderView.tsx", "PostEditor.tsx"),
    work("게시 시각 지정과 예약 취소", ["DateTimePicker", "RadioGroup"], "PostEditor.tsx", "rules.ts", "api.ts"),
    work("예제 시각과 게시 결과", ["Button", "Segmented"], "Clock.tsx", "PostList.tsx", "api.ts"),
  ] },
  audit: { category: "find", scene: "query", works: [
    work("기간과 처리자별 기록 검색", ["DataGrid", "DatePicker", "Select"], "Logs.tsx", "rules.ts", "api.ts"),
    work("변경 전후 값 비교", ["DescriptionList", "DataGrid"], "LogDetailPage.tsx", "rules.ts"),
    work("같은 대상의 이력과 목록 복귀", ["Select"], "LogDetailPage.tsx", "App.tsx", "api.ts"),
  ] },
  projects: { category: "schedule", scene: "gantt", works: [
    work("세 보기에서 일정과 상태 바꾸기", ["GanttChart", "KanbanBoard"], "ProjectPlanning.tsx", "Workspace.tsx", "use-plan.ts", "rules.ts"),
    work("목록에서 담당자와 진행률 고치기", ["DataGrid"], "PlanList.tsx", "rules.ts"),
    work("작업 추가와 상세 편집", ["Drawer", "DateRangePicker"], "TaskDrawer.tsx", "api.ts"),
    work("동시 수정 비교", ["Dialog", "RadioGroup"], "ConflictDialog.tsx", "api.ts"),
    work("변경 이력과 복구", ["Timeline"], "HistoryDrawer.tsx", "api.ts"),
  ] },
  assets: { category: "overview", scene: "table", works: [
    work("자산 목록과 등록", ["DataGrid", "Select", "Dialog"], "AssetList.tsx", "Dialogs.tsx", "FormDialog.tsx", "api.ts"),
    work("대여와 반납, 폐기", ["Drawer", "DatePicker", "RadioGroup"], "AssetDrawer.tsx", "Dialogs.tsx", "rules.ts", "api.ts"),
    work("실사와 불일치 기록", ["Progress", "Segmented", "TextField"], "StocktakeView.tsx", "Dialogs.tsx", "rules.ts", "api.ts"),
    work("자산별 처리 이력", ["Timeline"], "AssetDrawer.tsx", "api.ts"),
  ] },
  settings: { category: "overview", scene: "settings", works: [
    work("그룹별 설정 편집", ["Switch", "NumberField"], "SettingFields.tsx", "rules.ts"),
    work("적용 전후 로그인 화면 비교", ["Segmented"], "Preview.tsx", "Settings.tsx"),
    work("기본값 복원과 변경 확인", ["Table", "Dialog"], "Settings.tsx", "ReviewDialog.tsx", "rules.ts"),
    work("한 번에 적용", [], "Settings.tsx", "api.ts"),
    work("적용 이력", ["Timeline"], "History.tsx", "api.ts"),
  ] },
};

/** 개요 카드에 적는 대표 컴포넌트입니다. 상세 문서의 작업 목록에서 앞에 나온 것부터 고릅니다. */
export const mainComponents = (id: TemplateId, count = 4): TemplateComponent[] =>
  [...new Set(templateGuides[id].works.flatMap((item) => item.components))].slice(0, count);

/** 파일의 역할입니다. 패키지가 제공하지 않으며 내려받은 프로젝트에서 고쳐 쓰는 코드입니다. */
export const fileRole = (name: string) =>
  name === "api.ts" ? "모의 API" : name === "data.ts" ? "예제 데이터" : name.endsWith(".tsx") ? "예제 화면" : "예제 로직";
