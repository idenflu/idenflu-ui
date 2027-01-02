import { Alert, AlertDescription, AlertTitle } from "@idenflu/idf-ui-react";
import { ExampleCode } from "../../../components/ExampleCode";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference, KeyboardReference } from "./api-reference";
import { ManyCards } from "./many-cards.example";
import { KanbanBoardPlaygroundDemos } from "./playground-demo";
import { PurchaseRules } from "./rules.example";
import { SaveWithRecovery } from "./save.example";
import { TaskBoard } from "./task-board.example";
import { WorkOrderBoard } from "./work-orders.example";

export function KanbanBoardPage() {
  return (
    <>
      <Alert severity="info">
        <AlertTitle>실험 단계의 칸반 보드</AlertTitle>
        <AlertDescription>
          실험 단계에서는 속성 이름과 기본 스타일이 바뀔 수 있으니 업데이트할 때 변경 이력을 확인하세요.
        </AlertDescription>
      </Alert>
      <Section
        id="kanban-board-work-orders"
        title="상태별로 작업 옮기기"
        description="카드를 끌어 상태나 순서를 바꿔 보세요."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="상태별로 작업 옮기기 코드" code={sources["kanban-board/work-orders"]}>
          <WorkOrderBoard />
        </ExampleFrame>
        <ul>
          <li>카드를 다른 열로 옮기면 상태가 바뀌고, 같은 열 안에서 옮기면 순서가 바뀝니다.</li>
          <li>터치 화면에서는 카드의 손잡이를 끕니다. 끌기 어려우면 카드의 이동 메뉴에서 옮길 곳을 고르세요.</li>
          <li>담당자는 카드에 보이는 이름을 눌러 바꿉니다.</li>
          <li>
            키보드로 옮기는 방법은{" "}
            <a className="foundation-token-link" href="#/components/kanban-board?section=kanban-board-keyboard-title">키보드와 터치</a>에서 확인하세요.
          </li>
        </ul>
      </Section>
      <Section
        id="kanban-board-usage-guide"
        numbered={false}
        title="사용 기준"
        description="작업이 정해진 상태를 차례로 거치고, 상태마다 쌓인 양을 한눈에 봐야 할 때 KanbanBoard를 사용합니다."
      >
        <ul>
          <li>
            여러 항목의 값을 비교하거나 여러 열로 정렬하려면{" "}
            <a className="foundation-token-link" href="#/components/data-grid">DataGrid</a>를
            사용합니다. 시작일과 종료일, 작업 사이의 순서가 중요하면{" "}
            <a className="foundation-token-link" href="#/components/gantt-chart">GanttChart</a>를
            사용합니다.
          </li>
          <li>
            같은 업무를 간트, 칸반, 표로 바꿔 보여 주려면{" "}
            <a className="foundation-token-link" href="#/patterns/project-planning">프로젝트 일정 관리</a>를
            참고합니다. 세 화면이 데이터를 함께 쓰는 방법과 PNG, SVG, CSV로 저장하는 예제가 있습니다.
          </li>
          <li>
            열은 3~6개로 정하고 제목에는 상태 이름을 짧게 적습니다. 폭이 부족해 열이 옆으로
            넘치면 보드 위에 열 바로가기를 표시합니다.
          </li>
          <li>
            카드에는 다음 행동을 정하는 정보만 두세 가지 적습니다. 우선순위와 라벨은 renderCard에,
            마감일처럼 짧은 정보는 담당자 옆의 renderCardFooter에 넣습니다. 자세한 내용은 onCardOpen에서{" "}
            <a className="foundation-token-link" href="#/components/drawer">Drawer</a>를 열어 보여 줍니다.
          </li>
          <li>
            한 보드에 카드가 200장을 넘으면 virtualized를 지정합니다. 완료한 작업은 최근 항목만
            표시하는 편이 읽기 쉽습니다.
          </li>
          <li>
            보드 높이는 카드 수에 따라 늘어납니다. className이나 style로 높이를 지정하면 열마다
            따로 스크롤합니다.
          </li>
        </ul>
      </Section>
      <KanbanBoardPlaygroundDemos />
      <Section
        id="kanban-board-tasks"
        numbered={false}
        title="업무 보드"
        description="필터, 정렬, 가로 묶기와 상세 수정, 일괄 변경, 실행 취소를 한 화면에 모은 예제입니다. 카드 제목을 누르면 상세 화면을 열고, ‘여러 장 선택’을 누르면 카드를 골라 한 번에 바꿉니다."
      >
        <ExampleCode id="kanban-board-tasks-code" title="업무 보드 전체 코드" code={sources["kanban-board/task-board"]}>
          <TaskBoard />
        </ExampleCode>
        <ul>
          <li>
            <strong>필터</strong> · 화면에 보일 카드는 filterCard로 정합니다. 숨긴 카드도 열의 최대
            수에 포함하고, 보이는 카드 사이로 옮겨도 숨긴 카드의 순서를 유지합니다. cards를 직접
            걸러 전달하면 두 가지를 모두 잃습니다.
          </li>
          <li>
            <strong>정렬</strong> · compareCards는 화면의 순서만 바꿉니다. 정렬하는 동안에는 열 안의
            순서를 바꿀 수 없습니다. 다른 열로 옮긴 카드는 정렬한 위치에 놓이고, ‘직접 정한
            순서’로 돌아가면 그 열의 끝에 있습니다.
          </li>
          <li>
            <strong>가로 묶기</strong> · swimlanes의 setLaneId가 바꾼 카드를 반환하면 다른 묶음으로
            옮길 때 담당자나 프로젝트도 함께 바뀝니다. 생략하면 같은 묶음 안에서만 옮깁니다. 열의
            최대 수는 묶음마다가 아니라 열 전체에 적용합니다.
          </li>
          <li>
            <strong>마감일</strong> · 지난 기한, 오늘, 3일 안으로 나누고 색과 함께 ‘2일 지남’처럼 문구로
            적습니다. 며칠부터 임박으로 볼지는 업무마다 다르므로 예제의 dueOf에서 정합니다.
          </li>
          <li>
            <strong>일괄 변경</strong> · moveKanbanBoardCards와 assignKanbanBoardCards는 최대 수, 이동
            규칙과 카드의 잠금을 확인합니다. 바꿀 수 있는 카드만 바꾸고 나머지는 이유와 함께 알려
            주므로, 바꾸지 못한 카드를 선택한 채로 둡니다.
          </li>
          <li>
            <strong>실행 취소</strong> · 사용자가 한 일을 마지막부터 되돌립니다. 저장에 실패해 자동으로
            되돌리는 경우와는 다르므로 기록에 넣지 않습니다. 실패한 저장은 아래 ‘저장 실패와
            복구’처럼 따로 알립니다.
          </li>
          <li>
            <strong>상세 화면</strong> · 상태를 바꾸면 카드가 다른 열에 새로 그려집니다. 닫은 뒤
            actionsRef의 focusCard로 옮긴 카드에, 삭제했으면 다음 카드에 포커스를 돌려줍니다.
          </li>
          <li>
            <strong>열 편집</strong> · 카드가 있는 열은 필터로 가려져 있어도 삭제할 수 없습니다. 업무
            규칙이 기대는 ‘완료’ 열은 locked로 이름과 삭제를 막습니다.
          </li>
        </ul>
      </Section>
      <Section
        id="kanban-board-rules"
        title="이동 제한과 빈 열"
        description="‘라벨 용지 20롤’을 ‘발주’로 옮겨 보세요. 옮길 수 없는 이유를 열과 이동 메뉴에 표시합니다. ‘승인 대기’에는 두 장까지만 둘 수 있습니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="이동 제한과 빈 열 코드" code={sources["kanban-board/rules"]}>
          <PurchaseRules />
        </ExampleFrame>
        <ul>
          <li>
            열에 limit을 지정하면 제목 아래에 찬 정도를 표시합니다. 자리가 얼마 남지 않으면 ‘1장 더
            가능’을 중립색으로, 다 차면 ‘가득 참’을 경고색으로 표시하므로 카드를 끌기 전에 알 수
            있습니다.
          </li>
          <li>
            limit은 다른 열에서 들어오는 카드와 새 카드만 막습니다. 앱이 전달한 카드가 이미 최대
            수를 넘으면 ‘1장 초과’로 표시하고 그대로 둡니다.
          </li>
          <li>
            업무 규칙은 validateMove에서 이유를 문장으로 반환합니다. 화면의 규칙은 안내용이므로
            서버에서도 다시 확인합니다.
          </li>
          <li>
            disabled 카드는 이동 버튼을 표시하지 않고 담당자를 읽기 전용으로 바꿉니다. 이유가
            분명하지 않으면 renderCard에 ‘발주 완료’처럼 적습니다.
          </li>
          <li>카드가 없는 열에도 놓을 수 있습니다.</li>
        </ul>
      </Section>
      <Section
        id="kanban-board-save"
        title="저장 실패와 복구"
        description="카드를 옮기거나 담당자를 바꾸면 요청이 실패해 이전 상태로 돌아갑니다. ‘저장 실패 재현’을 끄고 다시 시도하면 저장합니다."
      >
        <ExampleFrame language="tsx" maxHeight={320} label="저장 실패와 복구 코드" code={sources["kanban-board/save"]}>
          <SaveWithRecovery />
        </ExampleFrame>
        <ul>
          <li>
            변경을 먼저 화면에 적용하고 저장합니다. 저장하는 카드에는 busy를 지정해 다음 변경을
            막습니다. 다른 카드는 계속 옮길 수 있습니다.
          </li>
          <li>
            실패하면 전체 목록을 이전 값으로 덮어쓰지 않고 change에 담긴 카드만 되돌립니다. 그래야
            그사이 바꾼 다른 카드가 유지됩니다.
          </li>
          <li>
            되돌린 카드에 포커스가 있었다면 옮겨진 자리에서도 유지합니다.
          </li>
          <li>
            앱이 이동을 받아들이지 않고 cards를 그대로 두면 카드는 원래 위치에 남고, 스크린 리더에
            이를 알립니다.
          </li>
        </ul>
      </Section>
      <Section
        id="kanban-board-many-cards"
        numbered={false}
        title="많은 카드"
        description="카드 1,500장 가운데 보이는 카드만 렌더링합니다. 열을 스크롤하거나 카드를 잡고 End를 눌러 끝까지 옮겨 보세요."
      >
        <ExampleCode id="kanban-board-many-cards-code" title="많은 카드 전체 코드" code={sources["kanban-board/many-cards"]}>
          <ManyCards />
        </ExampleCode>
        <ul>
          <li>
            virtualized를 지정하면 보드의 높이가 정해지고 열마다 따로 스크롤합니다. style이나
            className으로 높이를 바꿀 수 있습니다.
          </li>
          <li>
            카드의 높이는 서로 달라도 됩니다. 포커스가 있는 카드와 끌고 있는 카드는 화면 밖으로
            나가도 유지합니다.
          </li>
          <li>
            브라우저의 페이지 내 검색은 렌더링한 카드만 찾습니다. 검색 필드를 만들고 filterCard로
            거르세요.
          </li>
          <li>
            renderCard와 compareCards 같은 함수는 컴포넌트 밖이나 useCallback에 두세요. 렌더링마다
            새로 만들면 모든 카드를 다시 계산합니다.
          </li>
        </ul>
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}
