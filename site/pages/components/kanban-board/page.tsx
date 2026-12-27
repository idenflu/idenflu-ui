import { Alert, AlertDescription, AlertTitle, CodeBlock } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";
import sources from "../../../dist/demo-sources.json";
import { APIReference, KeyboardReference } from "./api-reference";
import { PurchaseRules } from "./rules.example";
import { SaveWithRecovery } from "./save.example";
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
        description="카드를 끌어 다른 열로 옮기거나 열 안에서 순서를 바꿉니다. 터치 화면에서는 카드의 손잡이를 끕니다. 끌기 어려우면 이동 메뉴를 사용하세요."
      >
        <WorkOrderBoard />
        <CodeBlock
          language="tsx"
          copy
          maxHeight={320}
          aria-label="상태별로 작업 옮기기 코드"
          code={sources["kanban-board/work-orders"]}
        />
      </Section>
      <Section
        id="kanban-board-usage-guide"
        numbered={false}
        title="사용 기준"
        description="작업이 정해진 상태를 차례로 거치고, 상태마다 쌓인 양을 한눈에 봐야 할 때 KanbanBoard를 사용합니다."
      >
        <ul>
          <li>
            여러 항목의 값을 비교하거나 정렬, 검색, 일괄 처리가 필요하면{" "}
            <a className="foundation-token-link" href="#/components/data-grid">DataGrid</a>를
            사용합니다. 두 화면을 함께 제공할 때는 같은 데이터를 쓰고{" "}
            <a className="foundation-token-link" href="#/components/segmented">Segmented</a>로
            전환합니다.
          </li>
          <li>
            열은 3~6개로 정하고 제목에는 상태 이름을 짧게 적습니다. 폭이 부족하면 보드를 옆으로
            스크롤합니다.
          </li>
          <li>
            모든 카드를 그리므로 한 보드에 200장 이하를 권합니다. 완료한 작업은 최근 항목만
            표시합니다.
          </li>
          <li>
            카드에는 다음 행동을 정하는 정보만 두세 가지 적습니다. 자세한 내용은 renderCard에 넣은
            버튼으로 <a className="foundation-token-link" href="#/components/drawer">Drawer</a>를
            열어 보여 줍니다.
          </li>
          <li>
            보드 높이는 카드 수에 따라 늘어납니다. className으로 높이를 지정하면 열마다 따로
            스크롤합니다.
          </li>
        </ul>
      </Section>
      <Section
        id="kanban-board-rules"
        title="이동 제한과 빈 열"
        description="‘라벨 용지 20롤’을 ‘발주’로 옮겨 보세요. 옮길 수 없는 이유를 열과 이동 메뉴에 표시합니다. ‘승인 대기’에는 두 장까지만 둘 수 있습니다."
      >
        <PurchaseRules />
        <ul>
          <li>
            열의 limit은 다른 열에서 들어오는 카드만 막습니다. 앱이 전달한 카드가 이미 최대 수를
            넘으면 개수를 위험 색으로 표시하고 그대로 둡니다.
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
        <CodeBlock
          language="tsx"
          copy
          maxHeight={320}
          aria-label="이동 제한과 빈 열 코드"
          code={sources["kanban-board/rules"]}
        />
      </Section>
      <Section
        id="kanban-board-save"
        title="저장 실패와 복구"
        description="카드를 옮기거나 담당자를 바꾸면 요청이 실패해 이전 상태로 돌아갑니다. ‘저장 실패 재현’을 끄고 다시 시도하면 저장합니다."
      >
        <SaveWithRecovery />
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
        <CodeBlock
          language="tsx"
          copy
          maxHeight={320}
          aria-label="저장 실패와 복구 코드"
          code={sources["kanban-board/save"]}
        />
      </Section>
      <APIReference />
      <KeyboardReference />
    </>
  );
}
