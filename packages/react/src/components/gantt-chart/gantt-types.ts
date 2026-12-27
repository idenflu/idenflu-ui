import type * as React from "react";
import type { FocusWithinProps } from "../../shared/forwarded-props";

/**
 * 시간 축의 배율입니다. day, week, month, quarter는 하루의 최소 너비를 정하고, fit은 표시 기간 전체를
 * 스크롤 없이 현재 너비에 맞춥니다.
 */
export type GanttChartScale = "day" | "week" | "month" | "quarter" | "fit";

/**
 * 작업 이름 옆에 나누어 표시할 수 있는 정보입니다. id는 작업 ID, assignee는 담당자, start는 시작일, end는 종료일,
 * duration은 종료일까지 포함한 달력일수, progress는 진행률입니다.
 */
export type GanttChartColumn = "id" | "assignee" | "start" | "end" | "duration" | "progress";

/**
 * 작업 ID 열에 표시할 값입니다. wbs는 1, 1.1 같은 계층 번호, sequence는 접힌 작업까지 포함해 전체 순서대로 1부터
 * 매긴 번호, id는 작업 데이터의 id입니다.
 */
export type GanttChartTaskIdMode = "wbs" | "sequence" | "id";

/** 작업의 상태입니다. normal은 정상 진행, delayed는 지연, done은 완료, onHold는 보류입니다. */
export type GanttChartTaskStatus = "normal" | "delayed" | "done" | "onHold";

/**
 * 두 작업을 잇는 방식입니다. 앞 글자는 선행 작업, 뒤 글자는 이 작업의 시작(S)과 종료(F)입니다. FS는 선행 작업이
 * 끝난 뒤 시작, SS는 선행 작업이 시작한 뒤 시작, FF는 선행 작업이 끝난 뒤 종료, SF는 선행 작업이 시작한 뒤
 * 종료합니다.
 */
export type GanttChartDependencyType = "FS" | "SS" | "FF" | "SF";

/** 작업이 기다리는 선행 작업 하나입니다. */
export interface GanttChartDependency {
  /** 선행 작업의 ID입니다. */
  taskId: string;
  /** 두 작업을 잇는 방식입니다. */
  type: GanttChartDependencyType;
}

/** GanttChart에 한 행으로 표시하는 작업입니다. */
export interface GanttChartTask {
  /** 작업의 고유 ID입니다. 데이터를 갱신해도 같아야 합니다. */
  id: string;
  /** 작업 이름입니다. 길면 줄을 바꿔 모두 표시합니다. */
  name: string;
  /**
   * 시작일입니다. YYYY-MM-DD로 적습니다. 정하지 않았으면 생략합니다.
   * @defaultValue undefined
   */
  start?: string | null;
  /**
   * 종료일입니다. YYYY-MM-DD로 적으며 이 날까지 기간에 포함합니다. 정하지 않았으면 생략합니다.
   * @defaultValue undefined
   */
  end?: string | null;
  /**
   * 진행률(%)입니다. 0보다 작거나 100보다 크면 가장 가까운 값으로 맞춥니다.
   * @defaultValue undefined
   */
  progress?: number | null;
  /**
   * 먼저 끝나야 하는 작업의 ID 목록입니다. 목록에 없는 ID와 자기 자신은 무시합니다. dependencies를 지정하면
   * 사용하지 않습니다.
   * @defaultValue undefined
   */
  dependsOn?: readonly string[];
  /**
   * 선행 작업과 잇는 방식의 목록입니다. 지정하면 빈 배열이어도 dependsOn 대신 사용합니다. 목록에 없는 ID와 자기
   * 자신은 무시하고, 같은 선행 작업을 여러 번 적으면 처음 것만 사용합니다.
   * @defaultValue undefined
   */
  dependencies?: readonly GanttChartDependency[];
  /**
   * 담당자나 상태처럼 이름 아래에 표시할 짧은 설명입니다.
   * @defaultValue undefined
   */
  description?: string;
  /**
   * 상위 작업의 ID입니다. 상위 작업의 기간과 진행률은 하위 작업에서 계산합니다. 목록에 없는 ID이거나
   * 순환하면 최상위 작업으로 표시합니다.
   * @defaultValue undefined
   */
  parentId?: string | null;
  /**
   * 기간 대신 하루를 다이아몬드로 표시합니다. 날짜는 end이며, end가 없으면 start를 사용합니다.
   * @defaultValue false
   */
  milestone?: boolean;
  /**
   * 작업의 상태입니다. 아이콘, 문구와 막대 모양으로 표시하며 날짜나 진행률에서 추정하지 않습니다.
   * @defaultValue undefined
   */
  status?: GanttChartTaskStatus | null;
  /**
   * 담당자입니다. 같은 값을 가진 작업의 기간이 겹치는지 확인하고 상세 툴팁에 표시합니다.
   * @defaultValue undefined
   */
  assignee?: string | null;
  /**
   * 처음 계획한 시작일입니다. YYYY-MM-DD로 적습니다. baselineEnd와 함께 지정하고 showBaseline을 켜면
   * 막대 아래에 기준 일정을 표시합니다.
   * @defaultValue undefined
   */
  baselineStart?: string | null;
  /**
   * 처음 계획한 종료일입니다. YYYY-MM-DD로 적으며 이 날까지 기간에 포함합니다.
   * @defaultValue undefined
   */
  baselineEnd?: string | null;
  /**
   * editable인 차트에서 이 작업의 일정과 진행률을 바꿀 수 없게 합니다. 작업 관리에서도 이 작업을 수정하거나
   * 삭제하고 하위 작업을 추가할 수 없습니다. 복제한 작업에는 이 값을 넣지 않습니다. 선행 작업의 연결도 바꿀 수
   * 없으므로 선행 작업을 삭제할 수 없지만, 다른 작업의 선행 작업으로는 연결할 수 있습니다.
   * @defaultValue false
   */
  readOnly?: boolean;
}

/** 근무하지 않는 날입니다. */
export interface GanttChartHoliday {
  /** 날짜입니다. YYYY-MM-DD로 적습니다. */
  date: string;
  /**
   * 휴일 이름입니다. 시간 축과 상세 툴팁에 표시합니다.
   * @defaultValue undefined
   */
  name?: string;
}

/** 영업일을 계산하는 기준입니다. */
export interface GanttChartCalendar {
  /**
   * 근무하는 요일입니다. 일요일 0부터 토요일 6까지 적습니다. 유효한 요일이 없으면 기본값을 사용합니다.
   * @defaultValue [1, 2, 3, 4, 5]
   */
  workingDays?: readonly number[];
  /**
   * 요일과 관계없이 근무하지 않는 날입니다.
   * @defaultValue []
   */
  holidays?: readonly GanttChartHoliday[];
}

/**
 * 확인할 문제의 종류입니다. dateConflict는 선행 작업이 끝나기 전의 시작처럼 연결과 맞지 않는 날짜,
 * predecessorIncomplete는 끝나지 않았거나 SS와 SF에서 시작하지 않은 선행 작업, assigneeOverlap은 같은 담당자의 겹친 기간, dependencyCycle은 서로 기다리는 선후 관계입니다.
 */
export type GanttChartIssueType =
  | "dateConflict"
  | "predecessorIncomplete"
  | "assigneeOverlap"
  | "dependencyCycle";

/** 한 작업에서 찾은 문제입니다. */
export interface GanttChartIssue {
  /** 문제의 종류입니다. */
  type: GanttChartIssueType;
  /** 문제를 표시할 작업의 ID입니다. */
  taskId: string;
  /**
   * 문제의 원인이 된 다른 작업의 ID 목록입니다. dependencyCycle에서는 순환 안에서 이 작업의 선행 작업인 것만
   * 넣습니다.
   */
  relatedTaskIds: string[];
  /**
   * dateConflict에서 시작일을 늦춰야 하는 일수입니다. FF와 SF 연결에서는 종료일을 늦춰야 하는 일수입니다. 선행
   * 작업이 여러 개면 가장 큰 값입니다.
   * @defaultValue undefined
   */
  days?: number;
}

/** findGanttChartIssues의 선택 설정입니다. */
export interface GanttChartIssueOptions {
  /**
   * 기준일입니다. YYYY-MM-DD로 적습니다. 이 날까지 시작했어야 하는 작업의 선행 작업도 확인합니다. 생략하면
   * 진행률이나 완료 상태로 시작한 것이 확실한 작업만 확인합니다.
   * @defaultValue undefined
   */
  today?: string | null;
  /**
   * 확인할 문제의 종류입니다.
   * @defaultValue 모든 종류
   */
  types?: readonly GanttChartIssueType[];
  /**
   * 담당자의 기간이 근무일에 겹치는지 판단할 기준입니다.
   * @defaultValue undefined
   */
  calendar?: GanttChartCalendar;
}

/** 의존 관계로 계산한 핵심 경로입니다. */
export interface GanttChartCriticalPath {
  /** 늦어지면 전체 종료일도 늦어지는 작업의 ID입니다. 전달한 순서를 따릅니다. */
  taskIds: string[];
  /** 날짜가 없거나 잘못되었거나 선후 관계가 순환해 계산에서 제외한 작업의 ID입니다. */
  skippedTaskIds: string[];
}

/** 일정이나 진행률을 바꾼 방법입니다. edit은 입력 창에서 저장한 변경입니다. */
export type GanttChartTaskChangeType = "move" | "start" | "end" | "progress" | "edit";

/** 작업 한 건의 일정 또는 진행률 변경입니다. */
export interface GanttChartTaskChange {
  /** 바꾼 방법입니다. */
  type: GanttChartTaskChangeType;
  /** 바꾸기 전의 작업입니다. */
  previous: GanttChartTask;
  /** 바꾼 값을 적용한 작업입니다. */
  task: GanttChartTask;
}

/**
 * 작업 목록의 변경입니다. type으로 구분합니다. add는 추가, edit은 작업 수정 창에서 저장한 수정, duplicate는 복제,
 * remove는 삭제, reorder는 순서나 상위 작업의 변경입니다.
 */
export type GanttChartTaskListChange =
  | {
      type: "add";
      /** 추가한 작업입니다. */
      task: GanttChartTask;
    }
  | {
      type: "edit";
      /** 수정하기 전의 작업입니다. */
      previous: GanttChartTask;
      /** 수정한 작업입니다. */
      task: GanttChartTask;
    }
  | {
      type: "duplicate";
      /** 복제할 때 고른 원본 작업입니다. */
      source: GanttChartTask;
      /** 원본에 대응하는 새 작업입니다. */
      task: GanttChartTask;
      /** 새로 만든 작업 전체입니다. task와 복제한 하위 작업이 목록 순서대로 들어 있습니다. */
      tasks: GanttChartTask[];
    }
  | {
      type: "remove";
      /** 삭제할 때 고른 작업입니다. */
      task: GanttChartTask;
      /** 삭제한 작업 전체입니다. task와 하위 작업이 목록 순서대로 들어 있습니다. */
      tasks: GanttChartTask[];
      /** 삭제한 작업과의 연결을 지운 나머지 작업입니다. 바꾼 뒤의 값입니다. */
      updatedTasks: GanttChartTask[];
    }
  | {
      type: "reorder";
      /** 옮기기 전의 작업입니다. */
      previous: GanttChartTask;
      /** 옮긴 작업입니다. */
      task: GanttChartTask;
      /** 원래 상위 작업의 ID입니다. 최상위이면 null입니다. */
      fromParentId: string | null;
      /** 새 상위 작업의 ID입니다. 최상위이면 null입니다. */
      toParentId: string | null;
      /** 원래 상위 작업 안에서의 순번입니다. 0부터 시작합니다. */
      fromIndex: number;
      /** 옮긴 뒤 새 상위 작업 안에서의 순번입니다. 0부터 시작합니다. */
      toIndex: number;
      /** 이동 실행 취소로 되돌린 변경이면 true입니다. */
      undo: boolean;
    };

/** 선행 작업 연결 한 건의 변경입니다. */
export interface GanttChartDependencyChange {
  /** add는 추가, edit은 같은 선행 작업의 연결 방식 변경, remove는 삭제입니다. */
  type: "add" | "edit" | "remove";
  /** 선행 작업을 기다리는 작업입니다. 바꾼 뒤의 값입니다. */
  task: GanttChartTask;
  /** 바꾸기 전의 연결입니다. add이면 null입니다. */
  previous: GanttChartDependency | null;
  /** 바꾼 연결입니다. remove이면 null입니다. */
  dependency: GanttChartDependency | null;
}

/** 한 번에 저장한 작업 연결의 변경입니다. */
export interface GanttChartDependenciesChange {
  /** 작업 연결 변경을 나타내는 값입니다. */
  type: "dependencies";
  /**
   * 추가, 수정하거나 삭제한 연결입니다. 연결을 다른 작업으로 옮기면 삭제와 추가로 나누어 전달합니다. 선행 작업의
   * 순서만 바뀌었으면 빈 배열입니다.
   */
  changes: GanttChartDependencyChange[];
}

/** 가상 스크롤 설정입니다. */
export interface GanttChartVirtualizationOptions {
  /**
   * 아직 렌더링하지 않은 행의 예상 높이(px)입니다. 16~1000 안에서 적용하며, 렌더링한 행은 실제 높이를
   * 사용합니다.
   * @defaultValue 64, compact에서는 36
   */
  estimateRowHeight?: number;
  /**
   * 보이는 영역의 앞뒤로 미리 렌더링할 행 수입니다. 0~100 안에서 적용합니다.
   * @defaultValue 8
   */
  overscan?: number;
}

/** 일정을 내보낼 파일 형식입니다. xlsx는 Excel 파일입니다. */
export type GanttChartExportFormat = "xlsx" | "pdf" | "png";

/** GanttChart 내부 요소에 추가할 클래스입니다. */
export interface GanttChartClassNames {
  /** 작업 한 건의 행입니다. */
  row?: string;
  /** 이름과 기간을 표시하고 가로로 스크롤해도 남는 셀입니다. */
  name?: string;
  /** 기간을 나타내는 막대나 마일스톤입니다. */
  bar?: string;
}

export interface GanttChartProps extends FocusWithinProps {
  /** 차트의 접근 가능한 이름입니다. */
  label: string;
  /** 표시할 순서대로 정렬한 작업입니다. 하위 작업은 상위 작업 바로 아래에 모아 표시합니다. */
  tasks: readonly GanttChartTask[];
  /**
   * 앱이 관리하는 시간 축의 배율입니다.
   * @defaultValue undefined
   */
  scale?: GanttChartScale;
  /**
   * scale을 생략했을 때 처음 적용할 배율입니다.
   * @defaultValue 'day'
   */
  defaultScale?: GanttChartScale;
  /**
   * 사용자가 배율을 바꾸면 새 배율을 전달합니다.
   * @defaultValue undefined
   */
  onScaleChange?: (scale: GanttChartScale) => void;
  /**
   * 배율 전환, 오늘로 이동, 계층과 문제 확인 버튼을 차트 위에 표시합니다.
   * @defaultValue true
   */
  showToolbar?: boolean;
  /**
   * 표시할 기간의 첫날입니다. YYYY-MM-DD로 적습니다. 생략하거나 형식이 잘못되면 가장 이른 작업이 있는
   * 주부터 표시합니다. month와 quarter 배율에서는 그 달과 분기부터 표시합니다.
   * @defaultValue undefined
   */
  rangeStart?: string;
  /**
   * 표시할 기간의 마지막 날입니다. YYYY-MM-DD로 적습니다. 생략하거나 형식이 잘못되면 가장 늦은 작업이
   * 있는 주까지 표시합니다. rangeStart보다 빠르면 두 값을 모두 무시합니다.
   * @defaultValue undefined
   */
  rangeEnd?: string;
  /**
   * 오늘로 표시할 날짜입니다. YYYY-MM-DD로 적습니다. null이면 표시하지 않습니다.
   * @defaultValue 브라우저의 오늘 날짜
   */
  today?: string | null;
  /**
   * 비근무일 표시, 영업일 수와 핵심 경로에 사용할 근무일 기준입니다.
   * @defaultValue 월요일부터 금요일까지 근무
   */
  calendar?: GanttChartCalendar;
  /**
   * 날짜 단위 눈금에 요일을 함께 표시합니다.
   * @defaultValue false
   */
  showWeekdays?: boolean;
  /**
   * 행의 간격입니다. compact는 이름을 한 줄로 줄이고 설명, 기간과 문제 문구를 상세 툴팁으로 옮깁니다.
   * @defaultValue 'default'
   */
  density?: "default" | "compact";
  /**
   * 막대에 마우스를 올리거나 키보드로 작업에 이동하면 기간, 영업일, 선후 관계와 문제를 툴팁으로 표시합니다.
   * 터치에서는 막대를 눌러 여닫습니다.
   * @defaultValue true
   */
  tooltip?: boolean;
  /**
   * 기준 일정이 있는 작업의 막대 아래에 기준 일정을 표시하고, 종료일의 차이를 행과 툴팁에 적습니다.
   * 끄면 표시 기간을 정할 때도 기준 일정을 제외합니다. 내보낸 파일에도 켰을 때만 넣습니다.
   * @defaultValue false
   */
  showBaseline?: boolean;
  /**
   * 늦어지면 전체 종료일도 늦어지는 작업과 이어진 선을 강조합니다.
   * @defaultValue false
   */
  showCriticalPath?: boolean;
  /**
   * 날짜 충돌, 끝나지 않은 선행 작업, 담당자의 겹친 기간과 순환 관계를 작업에 표시합니다. 일부만
   * 확인하려면 종류를 배열로 전달합니다.
   * @defaultValue false
   */
  showIssues?: boolean | readonly GanttChartIssueType[];
  /**
   * 앱이 관리하는 접힌 상위 작업의 ID 목록입니다.
   * @defaultValue undefined
   */
  collapsed?: readonly string[];
  /**
   * collapsed를 생략했을 때 처음 접어 둘 상위 작업의 ID 목록입니다.
   * @defaultValue []
   */
  defaultCollapsed?: readonly string[];
  /**
   * 상위 작업을 접거나 펼치면 접힌 작업의 전체 ID 목록을 전달합니다.
   * @defaultValue undefined
   */
  onCollapsedChange?: (taskIds: string[]) => void;
  /**
   * 앱이 관리하는 이름 칸의 너비(px)입니다. 96px보다 좁거나 차트 너비의 70%보다 넓으면 그 안으로 맞춰
   * 표시합니다. 작업 정보 열이 있으면 열까지 합쳐 70%를 넘지 않습니다.
   * @defaultValue undefined
   */
  nameWidth?: number;
  /**
   * nameWidth를 생략했을 때 처음 적용할 너비(px)입니다. 손잡이에서 Enter를 누르거나 더블클릭하면 이 너비로
   * 돌아갑니다.
   * @defaultValue 차트 너비의 38%, 약 112~256px
   */
  defaultNameWidth?: number;
  /**
   * 이름 칸의 너비를 바꾸면 새 너비(px)를 전달합니다. 드래그하는 동안에도 호출합니다. 이 속성이나
   * defaultNameWidth를 지정하면 너비 조절 손잡이를 표시합니다.
   * @defaultValue undefined
   */
  onNameWidthChange?: (width: number) => void;
  /**
   * 앱이 관리하는 작업 정보 열입니다. 적은 순서대로 작업 이름 옆에 표시하고 같은 열은 한 번만 표시합니다. id는
   * 순서와 관계없이 작업 이름 앞에 표시하며, 차트가 좁으면 이름 칸 안으로 옮깁니다. 빈 배열이거나 차트가 좁아 열을 놓을 수 없으면 작업 이름 아래에 요약합니다. onColumnsChange 없이 지정하면 열을
   * 고정합니다.
   * @defaultValue undefined
   */
  columns?: readonly GanttChartColumn[];
  /**
   * columns를 생략했을 때 처음 표시할 작업 정보 열입니다. 지정하면 도구 모음에 열 설정 버튼을 표시합니다.
   * @defaultValue undefined
   */
  defaultColumns?: readonly GanttChartColumn[];
  /**
   * 열 설정에서 열을 켜거나 끄면 표시할 열의 전체 목록을 전달합니다. 지정하면 도구 모음에 열 설정 버튼을
   * 표시합니다. 차트가 좁아 열을 접을 때는 호출하지 않습니다.
   * @defaultValue undefined
   */
  onColumnsChange?: (columns: GanttChartColumn[]) => void;
  /**
   * 작업 ID로 표시할 값입니다. columns나 defaultColumns에 id가 있거나 열 설정에서 켰을 때 사용합니다. 지정하면
   * 형식을 고정하고, 생략하면 계층 번호로 시작해 열 설정에서 바꿀 수 있습니다. 작업 데이터의 id는 바꾸지 않습니다.
   * @defaultValue undefined, 처음에는 'wbs'
   */
  taskIdMode?: GanttChartTaskIdMode;
  /**
   * 모든 작업의 일정과 진행률, 작업 목록, 순서와 연결을 바꿀 수 없게 합니다. editable, reorderable,
   * onTaskListChange와 onDependenciesChange를 지정해도 변경 버튼과 손잡이를 숨기고, 열려 있던 수정 창은
   * 저장하지 않고 닫습니다. 탐색, 선택, 배율, 열 설정, 접기, 작업 ID 복사와 내보내기는 그대로 사용할 수 있습니다.
   * @defaultValue false
   */
  readOnly?: boolean;
  /**
   * 막대를 끌거나 입력 창을 열어 일정과 진행률을 바꿀 수 있게 합니다. 하위 작업에서 계산하는 상위 작업은
   * 바꿀 수 없습니다.
   * @defaultValue false
   */
  editable?: boolean;
  /**
   * 일정이나 진행률을 바꾸면 새 작업 목록과 바뀐 내용을 전달합니다. 끄는 동안에는 호출하지 않고 놓을 때
   * 한 번 호출합니다. 앱이 tasks를 갱신해야 변경이 남습니다.
   * @defaultValue undefined
   */
  onTasksChange?: (tasks: GanttChartTask[], change: GanttChartTaskChange) => void;
  /**
   * 바꿀 수 없는 이유를 반환하면 변경을 막고 그 문구를 안내합니다. 바꿀 수 있으면 undefined나 null을
   * 반환합니다. 끄는 동안 여러 번 호출하므로 계산만 합니다.
   * @defaultValue undefined
   */
  validateTaskChange?: (change: GanttChartTaskChange) => string | null | undefined;
  /**
   * 수정 버튼이나 F2를 누르면 기본 입력 창 대신 호출합니다. 앱의 편집 화면을 열 때 사용합니다.
   * @defaultValue undefined
   */
  onTaskEdit?: (task: GanttChartTask) => void;
  /**
   * 작업을 추가, 수정, 복제, 삭제하거나 순서를 바꾸면 새 작업 목록과 바뀐 내용을 전달합니다. 전달하면 도구 모음에 작업 관리 버튼을
   * 표시합니다. 앱이 tasks를 갱신해야 변경이 남으며, onTasksChange와 같은 함수를 전달할 수 있습니다.
   * @defaultValue undefined
   */
  onTaskListChange?: (tasks: GanttChartTask[], change: GanttChartTaskListChange) => void;
  /**
   * 작업 이름 앞의 손잡이를 끌거나 키보드로 움직여 작업의 순서와 상위 작업을 바꿀 수 있게 합니다. onTaskListChange를
   * 함께 전달해야 사용할 수 있습니다. 하위 작업도 함께 옮기며, 놓거나 이동을 실행 취소할 때마다 onTaskListChange를
   * 한 번 호출합니다. 읽기 전용 작업은 옮길 수 없습니다.
   * @defaultValue false
   */
  reorderable?: boolean;
  /**
   * 작업 연결을 추가, 수정하거나 삭제하면 새 작업 목록과 바뀐 연결을 전달합니다. 전달하면 막대 끝을 끌어 연결할 수 있고 도구
   * 모음에 작업 연결 버튼을 표시합니다. 바뀐 작업의 선행 작업은 dependencies에 적고 dependsOn은 지웁니다. 앱이
   * tasks를 갱신해야 변경이 남습니다.
   * @defaultValue undefined
   */
  onDependenciesChange?: (tasks: GanttChartTask[], change: GanttChartDependenciesChange) => void;
  /**
   * 작업 선택 방식입니다. single은 한 작업을 선택하고, 다시 누르면 해제합니다.
   * @defaultValue 'none'
   */
  selectionMode?: "none" | "single";
  /**
   * 앱이 관리하는 선택한 작업의 ID입니다. null이면 선택하지 않은 상태입니다.
   * @defaultValue undefined
   */
  selectedTaskId?: string | null;
  /**
   * selectedTaskId를 생략했을 때 처음 선택할 작업의 ID입니다.
   * @defaultValue null
   */
  defaultSelectedTaskId?: string | null;
  /**
   * 작업을 선택하면 ID를, 해제하면 null을 전달합니다.
   * @defaultValue undefined
   */
  onSelectedTaskIdChange?: (taskId: string | null) => void;
  /**
   * 보이는 행과 앞뒤 일부만 렌더링합니다. 수백 건이 넘는 일정에 사용합니다. maxHeight를 생략하면 최대
   * 높이 480px를 적용합니다.
   * @defaultValue false
   */
  virtualized?: boolean | GanttChartVirtualizationOptions;
  /**
   * 시간 축을 포함한 차트 영역의 최대 높이입니다. 숫자는 px이며 넘치면 시간 축을 남기고 작업만
   * 스크롤합니다.
   * @defaultValue undefined, 가상 스크롤에서는 480
   */
  maxHeight?: number | string;
  /**
   * 도구 모음에 내보내기 버튼을 표시합니다. 스크롤 밖에 있거나 가상 스크롤로 렌더링하지 않은 작업도 모두 저장합니다.
   * Excel에는 접힌 하위 작업과 표시 기간 밖의 날짜까지, PDF와 PNG에는 펼친 작업을 현재 배율과 표시 기간으로 저장합니다.
   * showToolbar가 false이거나 작업이 없으면 표시하지 않습니다.
   * @defaultValue false
   */
  exportable?: boolean;
  /**
   * 선택할 수 있는 파일 형식입니다. 배열 순서대로 표시하며, 빈 배열이면 버튼을 표시하지 않습니다.
   * @defaultValue ['xlsx', 'pdf', 'png']
   */
  exportFormats?: readonly GanttChartExportFormat[];
  /**
   * 저장할 파일 이름입니다. 형식에 맞는 확장자를 붙이고 파일 이름에 쓸 수 없는 문자는 _로 바꿉니다.
   * @defaultValue 'gantt-chart'
   */
  exportFileName?: string;
  /**
   * 작업이 없을 때 표시할 내용입니다.
   * @defaultValue LocaleProvider의 ganttChart.empty · '등록된 작업이 없습니다.'
   */
  emptyMessage?: React.ReactNode;
  /**
   * 바깥 요소의 id입니다.
   * @defaultValue undefined
   */
  id?: string;
  /**
   * 바깥 요소에 추가할 클래스입니다.
   * @defaultValue undefined
   */
  className?: string;
  /**
   * 내부 요소에 클래스를 추가합니다. row, name, bar 키를 사용합니다.
   * @defaultValue undefined
   */
  classNames?: GanttChartClassNames;
}
