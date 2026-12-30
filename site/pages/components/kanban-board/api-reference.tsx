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
          ["onColumnsChange", "undefined", "지정하면 열 메뉴와 ‘열 추가’를 표시하고 (새 열 목록, 바뀐 내용)을 전달합니다. 이름 바꾸기, 앞뒤로 이동, 삭제를 할 수 있습니다. 카드가 있는 열은 필터로 가려져 있어도 삭제할 수 없습니다."],
          ["collapsible", "false", "열을 좁게 접는 버튼을 표시합니다. 접은 열에도 카드를 놓을 수 있고 맨 끝에 놓입니다."],
          ["collapsedColumnIds", "undefined", "접은 열의 id를 앱에서 관리합니다. onCollapsedColumnIdsChange와 함께 사용합니다."],
          ["defaultCollapsedColumnIds", "[]", "collapsedColumnIds를 생략했을 때 처음 접어 둘 열입니다."],
          ["onCollapsedColumnIdsChange", "undefined", "열을 접거나 펼치면 접은 열의 새 목록을 전달합니다."],
          ["columnNavigation", "true", "열이 옆으로 넘칠 때만 보드 위에 열 바로가기를 표시합니다. 누르면 그 열로 스크롤하고 포커스를 옮깁니다."],
          ["cards", "undefined", "앱에서 관리하는 카드 목록입니다. 배열의 순서가 열 안의 순서이고 onCardsChange와 함께 사용합니다."],
          ["defaultCards", "[]", "cards를 생략했을 때 처음 표시할 카드 목록입니다. 이후 변경은 KanbanBoard가 관리합니다."],
          ["onCardsChange", "undefined", "카드를 옮기거나 담당자를 바꾸면 (새 목록, 바뀐 내용)을 전달합니다. 끄는 동안에는 호출하지 않고 놓을 때 한 번 호출합니다. 제자리에 놓거나 취소하면 호출하지 않습니다. 저장한 뒤 cards를 갱신해도 되며, 스크린 리더에는 먼저 이동을 요청했다고 알리고 반영되면 새 위치를 알립니다."],
          ["onCardAdd", "undefined", "지정하면 열 아래에 ‘카드 추가’를 표시하고, 제목을 입력하면 { title, columnId, laneId }를 전달합니다. 앱이 id를 붙여 cards의 끝에 넣습니다. 추가한 뒤에도 입력란을 열어 두어 이어서 입력할 수 있습니다."],
          ["onCardOpen", "undefined", "지정하면 카드 제목이 버튼이 되고, 누르면 카드를 전달합니다. 제목을 잡고 끌 수도 있습니다."],
          ["assignees", "undefined", "담당자 목록입니다. 지정하면 카드에 담당자의 이름과 머리글자를 표시하고, 누르면 바꿀 수 있습니다."],
          ["validateMove", "undefined", "옮길 수 없는 이유를 반환하면 이동을 막고 안내합니다. 옮길 수 있으면 undefined나 null을 반환합니다. 끄는 동안과 이동 메뉴를 열 때 여러 번 호출하므로 요청을 보내지 않습니다."],
          ["filterCard", "undefined", "표시할 카드만 true를 반환합니다. 숨긴 카드도 열의 limit과 순서에 남습니다."],
          ["compareCards", "undefined", "열 안의 카드를 정렬해 표시합니다. cards의 순서는 바꾸지 않습니다. 정렬하는 동안에는 열 안의 순서를 바꿀 수 없습니다."],
          ["swimlanes", "undefined", "카드의 필드로 보드를 가로로 묶습니다. 아래 KanbanBoardSwimlanes 항목을 전달합니다."],
          ["selectable", "false", "카드마다 선택 체크박스를 표시합니다. disabled 카드는 선택할 수 없습니다."],
          ["selectedCardIds", "undefined", "선택한 카드의 id를 앱에서 관리합니다. onSelectedCardIdsChange와 함께 사용합니다."],
          ["defaultSelectedCardIds", "[]", "selectedCardIds를 생략했을 때 처음 선택할 카드입니다."],
          ["onSelectedCardIdsChange", "undefined", "선택을 바꾸면 cards에 있는 선택한 카드의 id를 전달합니다."],
          ["renderCard", "undefined", "카드의 제목과 담당자 사이에 표시할 내용입니다. 버튼과 링크도 넣을 수 있으며 여기에서 누르면 카드를 끌지 않습니다. 다른 열로 옮기면 내용을 새로 만들므로 유지할 상태는 앱에 둡니다."],
          ["renderCardFooter", "undefined", "담당자와 같은 줄에 표시할 짧은 내용입니다. 폭이 좁으면 다음 줄로 내려갑니다."],
          ["virtualized", "false", "열마다 보이는 카드만 렌더링합니다. 보드의 높이는 40rem과 화면 높이의 80% 가운데 작은 값이며 className이나 style로 바꿉니다. swimlanes와 함께 쓰면 칸마다 따로 스크롤합니다."],
          ["readOnly", "false", "이동, 카드 추가, 열 추가와 편집 버튼을 숨기고 담당자를 읽기 전용으로 표시합니다. 입력 중이던 제목은 저장하지 않고 닫습니다. 카드 열기와 선택, 열 접기와 바로가기는 계속 사용할 수 있습니다. renderCard에 넣은 버튼과 onCardOpen으로 여는 화면의 수정은 앱에서 막습니다. 카드 한 장만 막으려면 카드의 disabled를 지정합니다."],
          ["actionsRef", "undefined", "포커스를 옮기는 focusCard(cardId)와 focusColumn(columnId)를 받습니다. 화면에 없는 대상이면 false를 반환합니다."],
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
          ["headerSummary", "undefined", "펼친 열의 제목과 건수 아래에 합계 등 짧은 정보를 표시합니다. 열의 이름과 이동 메뉴에는 포함하지 않습니다. 필터를 적용했다면 화면에 표시한 카드로 합계를 계산합니다."],
          ["limit", "undefined", "열에 둘 수 있는 최대 카드 수입니다. 필터로 숨긴 카드도 셉니다. 가득 차면 다른 열에서 옮기거나 새로 추가할 수 없고, 열 안의 순서는 바꿀 수 있습니다."],
          ["color", "undefined", "제목 앞에 표시하는 점의 색입니다. 색만으로 상태를 구분하지 않도록 제목에도 상태를 적습니다."],
          ["locked", "false", "이름을 바꾸거나 삭제할 수 없게 합니다. 순서를 바꾸거나 접을 수는 있습니다."],
          ["hideCardAdd", "false", "‘카드 추가’를 이 열에서만 숨깁니다."],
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
          ["avatar", "undefined", "이름 앞의 원에 넣을 이미지입니다. 장식으로 처리하므로 img의 alt는 비워 둡니다. 생략하면 이름의 첫 글자를 표시합니다."],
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
          ["fromIndex / toIndex", "필수", "옮기기 전과 옮긴 뒤 열 안에서의 순번입니다. 0부터 시작하고, 필터로 숨긴 카드와 다른 가로 묶음의 카드도 함께 셉니다."],
          ["fromLaneId / toLaneId", "undefined", "옮기기 전과 옮긴 뒤의 가로 묶음입니다. swimlanes를 지정했을 때만 있습니다."],
          ["laneCard", "undefined", "다른 묶음으로 옮길 때 setLaneId가 반환한 카드입니다. validateMove에는 전달하지 않습니다."],
        ]}
      />
      <ReferenceTable
        label="KanbanBoardSwimlanes 항목"
        contracts="KanbanBoardSwimlanes"
        rows={[
          ["lanes", "필수", "위에서부터 표시할 묶음의 { id, title }입니다."],
          ["getLaneId", "필수", "카드가 속한 묶음의 id를 반환합니다. lanes에 없는 값이면 맨 아래 ‘기타’에 표시합니다."],
          ["setLaneId", "undefined", "카드를 다른 묶음으로 옮길 때 필드를 바꾼 카드를 반환합니다. 생략하면 같은 묶음 안에서만 옮길 수 있습니다."],
        ]}
      />
      <ReferenceTable
        label="KanbanBoardColumnChange 항목"
        rows={[
          ["type: 'add'", "{ column, index }", "-", "추가한 열과 위치입니다. id는 column-5처럼 겹치지 않게 만듭니다. 서버의 id를 쓰려면 저장한 뒤 columns에서 바꿉니다."],
          ["type: 'rename'", "{ column, title }", "-", "바꾸기 전의 열과 새 이름입니다."],
          ["type: 'move'", "{ column, fromIndex, toIndex }", "-", "옮긴 열과 이전 위치, 새 위치입니다."],
          ["type: 'remove'", "{ column, index }", "-", "삭제한 열과 있던 위치입니다."],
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
          ["moveKanbanBoardCards", "(cards, { cardIds, toColumnId }, { columns, validateMove }) => { cards, changes, refused }", "-", "여러 카드를 한 열의 끝으로 옮깁니다. 최대 수, 이동 규칙, disabled와 busy를 카드마다 확인하고 바꾸지 못한 카드는 refused에 이유(limit, rule, locked)와 함께 담습니다."],
          ["assignKanbanBoardCards", "(cards, { cardIds, assigneeId }) => { cards, changes, refused }", "-", "여러 카드의 담당자를 바꿉니다. disabled와 busy 카드는 refused에 담습니다."],
          ["undoKanbanBoardChanges", "(cards, changes) => Card[]", "-", "이동과 담당자 변경을 뒤에서부터 되돌린 새 목록을 반환합니다. 그사이 바뀐 다른 카드와 필드는 유지합니다."],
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
          ["column", 'data-limit="near"', "limit까지 남은 자리가 한 장이거나 20% 이하일 때", "가득 차면 \"full\", 넘으면 \"exceeded\"이고 여유가 있으면 생략합니다."],
          ["column", 'data-collapsed="true"', "열을 접은 동안", "속성을 생략합니다."],
          ["card", 'data-selected="true"', "카드를 선택했을 때", "속성을 생략합니다."],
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
          ["ArrowUp / ArrowDown", "가로로 묶은 보드의 잡은 카드", "묶음 고르기", "묶음의 처음이나 끝에서 한 번 더 누르면 위나 아래 묶음으로 갑니다. 정렬한 보드에서는 바로 다음 묶음을 고릅니다."],
          ["Escape", "잡거나 끄는 카드", "취소", "원래 위치에 둡니다. 다른 곳으로 포커스를 옮겨도 취소합니다. 다른 카드가 추가되거나 옮겨져도 이웃한 카드를 기준으로 이동을 계속하고, 이 카드가 옮겨지거나 잠기거나 놓을 위치를 정할 수 없게 되면 취소합니다."],
          ["Enter / Space / ArrowDown", "이동 메뉴 버튼", "메뉴 열기", "위·아래, 맨 위·맨 아래, 다른 열로 이동을 고릅니다. 옮길 수 없는 항목에는 이유를 함께 표시합니다."],
          ["Enter", "새 카드나 열의 이름", "추가", "입력한 이름으로 추가합니다. 카드는 입력란을 열어 두어 이어서 추가할 수 있습니다. 한글을 조합하는 중의 Enter는 추가하지 않습니다."],
          ["Escape", "새 카드나 열의 이름", "취소", "입력란을 닫고 열었던 버튼으로 포커스를 돌려줍니다."],
          ["끌기", "카드", "이동", "마우스와 펜은 카드의 빈 곳이나 손잡이를, 터치는 손잡이를 끕니다. 가장자리로 가져가면 스크롤합니다. 보드 밖에 놓으면 취소합니다."],
        ]}
      />
    </Section>
  );
}
