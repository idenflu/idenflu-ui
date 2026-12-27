import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";
import { ClassNamesTable, StateTable } from "../style-target-tables";

export function APIReference() {
  return (
    <Section
      id="kanban-board-api"
      numbered={false}
      title="KanbanBoard API"
      description="보드와 열은 이름이 있는 group이고 카드는 목록의 항목입니다. div 속성과 data-* 속성은 보드의 바깥 요소에 전달합니다."
    >
      <ReferenceTable
        label="KanbanBoard 속성"
        contracts="KanbanBoard"
        rows={[
          ["label", "필수", "보드의 접근 가능한 이름입니다. 화면에는 표시하지 않습니다."],
          ["columns", "필수", "왼쪽부터 표시할 열입니다. id는 보드 안에서 겹치지 않아야 합니다."],
          ["cards", "undefined", "앱에서 관리하는 카드 목록입니다. 배열의 순서가 열 안의 순서이고 onCardsChange와 함께 사용합니다."],
          ["defaultCards", "[]", "cards를 생략했을 때 처음 표시할 카드 목록입니다. 이후 변경은 KanbanBoard가 관리합니다."],
          ["onCardsChange", "undefined", "카드를 옮기거나 담당자를 바꾸면 (새 목록, 바뀐 내용)을 전달합니다. 끄는 동안에는 호출하지 않고 놓을 때 한 번 호출합니다. 제자리에 놓거나 취소하면 호출하지 않습니다."],
          ["assignees", "undefined", "담당자 목록입니다. 지정하면 카드마다 담당자를 고르는 필드를 표시합니다."],
          ["validateMove", "undefined", "옮길 수 없는 이유를 반환하면 이동을 막고 안내합니다. 옮길 수 있으면 undefined나 null을 반환합니다. 끄는 동안과 이동 메뉴를 열 때 여러 번 호출하므로 요청을 보내지 않습니다."],
          ["renderCard", "undefined", "카드의 제목과 담당자 사이에 표시할 내용입니다. 버튼과 링크도 넣을 수 있으며 여기에서 누르면 카드를 끌지 않습니다. 다른 열로 옮기면 내용을 새로 만들므로 유지할 상태는 앱에 둡니다."],
          ["readOnly", "false", "모든 카드의 이동 버튼을 숨기고 담당자를 읽기 전용으로 표시합니다."],
          ["className", "undefined", "보드의 바깥 요소에 클래스를 추가합니다. 높이를 지정하면 열마다 따로 스크롤합니다."],
          ["classNames", "undefined", "column은 열, card는 카드에 클래스를 추가합니다."],
          ["ref", "undefined", "보드의 바깥 div를 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="KanbanBoardColumn 항목"
        contracts="KanbanBoardColumn"
        rows={[
          ["id", "필수", "카드의 columnId와 연결하는 값입니다."],
          ["title", "필수", "열의 제목입니다. 이동 메뉴와 스크린 리더 안내에도 사용합니다."],
          ["limit", "undefined", "열에 둘 수 있는 최대 카드 수입니다. 가득 차면 다른 열에서 옮길 수 없고, 열 안의 순서는 바꿀 수 있습니다."],
        ]}
      />
      <ReferenceTable
        label="KanbanBoardCard 항목"
        contracts="KanbanBoardCard"
        rows={[
          ["id", "필수", "보드 안에서 겹치지 않는 값입니다."],
          ["title", "필수", "카드에 표시하는 제목입니다. 이동 버튼과 담당자 필드의 이름에도 사용합니다."],
          ["columnId", "필수", "카드가 놓인 열의 id입니다. columns에 없으면 표시하지 않지만 목록에서 지우지 않습니다."],
          ["assigneeId", "undefined", "담당자의 id입니다. null이나 undefined이면 담당자가 없습니다."],
          ["disabled", "false", "카드의 이동과 담당자 변경을 막고 이동 버튼을 숨깁니다."],
          ["busy", "false", "변경을 저장하는 동안 지정합니다. 진행 중으로 표시하고 다음 변경을 막습니다. 버튼과 포커스는 유지합니다."],
        ]}
      />
      <ReferenceTable
        label="KanbanBoardAssignee 항목"
        contracts="KanbanBoardAssignee"
        rows={[
          ["id", "필수", "카드의 assigneeId와 연결하는 값입니다."],
          ["name", "필수", "목록과 카드에 표시하는 이름입니다."],
          ["disabled", "false", "새로 지정할 수 없게 합니다. 이미 지정한 카드에는 이름을 계속 표시합니다."],
        ]}
      />
      <ReferenceTable
        label="KanbanBoardMove 항목"
        contracts="KanbanBoardMove"
        rows={[
          ["type", "필수", "이동을 나타내는 'move'입니다."],
          ["card", "필수", "옮기기 전의 카드입니다."],
          ["fromColumnId / toColumnId", "필수", "원래 열과 대상 열의 id입니다. 순서만 바꾸면 같습니다."],
          ["fromIndex / toIndex", "필수", "옮기기 전과 옮긴 뒤 열 안에서의 순번입니다. 0부터 시작합니다."],
        ]}
      />
      <ReferenceTable
        label="KanbanBoardAssigneeChange 항목"
        contracts="KanbanBoardAssigneeChange"
        rows={[
          ["type", "필수", "담당자 변경을 나타내는 'assignee'입니다."],
          ["card", "필수", "바꾸기 전의 카드입니다."],
          ["fromAssigneeId / toAssigneeId", "필수", "이전 담당자와 새 담당자의 id입니다. 담당자가 없으면 null입니다."],
        ]}
      />
      <ReferenceTable
        label="KanbanBoard 함수"
        rows={[
          ["moveKanbanBoardCard", "(cards, { cardId, toColumnId, toIndex }) => Card[]", "-", "카드 한 장을 옮긴 새 목록을 반환합니다. 다른 카드의 순서는 유지합니다. 저장에 실패한 이동을 되돌릴 때 fromColumnId와 fromIndex를 전달합니다. 순번이 열의 길이를 넘으면 맨 끝에 놓습니다."],
        ]}
      />
      <ClassNamesTable
        label="KanbanBoard classNames"
        rows={[
          ["column", "제목과 카드 목록을 포함한 열입니다. 너비를 바꿀 때 flex-basis를 지정합니다.", "열마다 1개"],
          ["card", "카드인 li입니다.", "카드마다 1개"],
        ]}
      />
      <StateTable
        label="KanbanBoard 상태 속성"
        rows={[
          ["className", 'data-moving="true"', "카드를 끌거나 키보드로 잡은 동안", "속성을 생략합니다."],
          ["column", 'data-over="true"', "카드를 놓을 열일 때", "속성을 생략합니다."],
          ["column", 'data-blocked="true"', "이 열에 놓을 수 없을 때 data-over와 함께", "속성을 생략합니다."],
          ["card", 'data-movable="true"', "카드를 옮길 수 있을 때", "readOnly, disabled, busy이면 생략합니다."],
          ["card", 'data-moving="true"', "이 카드를 끌거나 키보드로 잡은 동안", "속성을 생략합니다."],
          ["card", 'aria-busy="true"', "busy를 지정한 동안", "속성을 생략합니다."],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="kanban-board-keyboard"
      numbered={false}
      title="키보드와 터치"
      description="끌기로 할 수 있는 이동은 손잡이의 키보드 조작과 이동 메뉴로도 할 수 있습니다. 옮긴 뒤에는 사용하던 버튼에 포커스를 유지하고 새 위치를 스크린 리더에 알립니다."
    >
      <ReferenceTable
        label="KanbanBoard 키보드와 터치"
        rows={[
          ["Enter / Space", "손잡이", "잡기·놓기", "카드를 잡고, 다시 누르면 표시한 위치에 놓습니다. 놓을 수 없는 위치라면 이유를 알리고 계속 잡고 있습니다."],
          ["ArrowUp / ArrowDown", "잡은 카드", "순서 고르기", "열 안에서 한 칸씩 옮길 위치를 고릅니다."],
          ["ArrowLeft / ArrowRight", "잡은 카드", "열 고르기", "화면에서 왼쪽이나 오른쪽에 있는 열을 고릅니다."],
          ["Home / End", "잡은 카드", "처음·끝", "열의 맨 위나 맨 아래를 고릅니다."],
          ["Escape", "잡거나 끄는 카드", "취소", "원래 위치에 둡니다. 다른 곳으로 포커스를 옮겨도 취소합니다."],
          ["Enter / Space / ArrowDown", "이동 메뉴 버튼", "메뉴 열기", "위·아래, 맨 위·맨 아래, 다른 열로 이동을 고릅니다. 옮길 수 없는 항목에는 이유를 함께 표시합니다."],
          ["끌기", "카드", "이동", "마우스와 펜은 카드의 빈 곳이나 손잡이를, 터치는 손잡이를 끕니다. 가장자리로 가져가면 스크롤합니다. 보드 밖에 놓으면 취소합니다."],
        ]}
      />
    </Section>
  );
}
