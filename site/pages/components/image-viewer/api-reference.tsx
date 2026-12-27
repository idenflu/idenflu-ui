import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";
import { ClassNamesTable, StateTable } from "../style-target-tables";

export function APIReference() {
  return (
    <Section
      id="image-viewer-api"
      numbered={false}
      title="ImageViewer API"
      description="화면 전체를 덮는 모달 dialog입니다. 여닫기, 포커스와 스크롤 처리는 Dialog와 같습니다. 열 때와 이미지를 넘길 때마다 확대, 회전, 위치를 처음 상태로 되돌립니다."
    >
      <ReferenceTable
        label="ImageViewer 속성"
        contracts="ImageViewer"
        rows={[
          ["images", "필수", "표시할 이미지 목록입니다. 빈 배열이면 표시할 이미지가 없다고 안내합니다. 열린 동안 목록이 줄면 현재 순번을 목록 안으로 맞춥니다."],
          ["index", "undefined", "앱에서 관리하는 현재 순번입니다. 0부터 시작하며 onIndexChange와 함께 사용합니다."],
          ["defaultIndex", "0", "index를 생략했을 때 처음 표시할 순번입니다. 다시 열면 마지막으로 본 이미지를 표시합니다."],
          ["onIndexChange", "undefined", "버튼, 방향키, 스와이프로 이미지를 넘기면 새 순번을 전달합니다. 목록이 줄어 순번을 맞출 때는 호출하지 않습니다."],
          ["open", "undefined", "앱에서 관리하는 열림 상태입니다. 생략하면 ImageViewer가 상태를 직접 관리합니다."],
          ["defaultOpen", "false", "open을 생략했을 때의 처음 열림 상태입니다."],
          ["onOpenChange", "undefined", "닫기 버튼이나 Escape로 닫기를 요청하면 false를 전달합니다."],
          ["downloadable", "false", "원본 다운로드 버튼을 표시합니다."],
          ["onDownload", "undefined", "기본 다운로드 대신 실행합니다. Promise를 반환하면 끝날 때까지 진행 중으로 표시하고, 거부되면 오류를 안내합니다. downloadable도 지정해야 버튼이 나옵니다."],
          ["motion", "true", "여닫을 때 모션을 적용합니다. 기기에서 동작 줄이기를 켜면 이 값과 관계없이 바로 여닫고, 확대와 회전도 바로 바뀝니다."],
          ["className", "undefined", "dialog 요소에 클래스를 추가합니다."],
          ["classNames", "undefined", "stage는 이미지를 표시하는 영역, image는 현재 이미지에 클래스를 추가합니다."],
          ["ref", "undefined", "실제 dialog 요소를 가리킵니다."],
        ]}
      />
      <ReferenceTable
        label="ImageViewerImage 항목"
        contracts="ImageViewerImage"
        rows={[
          ["src", "필수", "이미지 주소이거나 File·Blob입니다. File과 Blob의 로컬 주소는 표시하는 동안에만 만들고 ImageViewer가 해제합니다."],
          ["name", "필수", "위쪽에 표시하는 파일 이름입니다. dialog의 이름과 내려받는 파일의 이름으로도 사용합니다."],
          ["alt", "name", "이미지의 내용을 설명하는 대체 텍스트입니다."],
          ["downloadSrc", "src", "내려받을 원본입니다. 화면에 줄인 이미지를 표시할 때 지정합니다."],
        ]}
      />
      <ClassNamesTable
        label="ImageViewer classNames"
        rows={[
          ["stage", "이미지를 표시하고 끌어서 옮기는 영역입니다. 배경색을 바꿀 때 사용합니다.", "열린 동안 1개"],
          ["image", "현재 이미지인 img입니다. 크기와 transform은 ImageViewer가 정합니다.", "이미지를 표시할 때 1개"],
        ]}
      />
      <StateTable
        label="ImageViewer 상태 속성"
        rows={[
          ["className", "open", "열려 있을 때", "속성을 생략합니다."],
          ["stage", 'aria-busy="true"', "이미지를 불러오는 동안", '"false"입니다.'],
        ]}
      />
    </Section>
  );
}

export function KeyboardReference() {
  return (
    <Section
      id="image-viewer-keyboard"
      numbered={false}
      title="키보드와 제스처"
      description="열면 닫기 버튼에 포커스를 놓고, 닫으면 열기 전 요소로 돌려보냅니다. 방향키와 확대 키는 어느 버튼에 포커스가 있어도 동작합니다."
    >
      <ReferenceTable
        label="ImageViewer 키보드와 제스처"
        rows={[
          ["ArrowLeft / ArrowRight", "ImageViewer 안", "넘기기", "이전·다음 이미지를 표시합니다. 첫 장과 마지막 장에서 멈춥니다."],
          ["+ / -", "ImageViewer 안", "확대·축소", "한 단계씩 바꾸며 100%에서 한 번 멈춥니다. 화면에 맞춘 크기보다 작아지지 않습니다."],
          ["0", "ImageViewer 안", "화면에 맞춤", "회전은 유지하고 이미지 전체가 보이는 크기로 되돌립니다."],
          ["Shift + 방향키", "확대한 이미지", "이동", "누른 방향에 가려진 부분을 보여 줍니다. 이미지 가장자리에서 멈춥니다."],
          ["Tab / Shift+Tab", "ImageViewer 안", "포커스 이동", "사용할 수 있는 버튼 사이를 순환합니다."],
          ["Escape", "ImageViewer 안", "닫기", "버튼의 툴팁이 열려 있으면 툴팁을 먼저 닫습니다."],
          ["휠·두 손가락 벌리기", "이미지 영역", "확대·축소", "포인터나 손가락 사이의 지점을 기준으로 바꿉니다."],
          ["끌기", "확대한 이미지", "이동", "마우스, 터치, 펜으로 옮깁니다."],
          ["옆으로 밀기", "화면에 맞춘 이미지", "넘기기", "터치와 펜에서 이미지를 넘깁니다. 확대한 상태에서는 이미지를 옮깁니다."],
          ["더블클릭·두 번 누르기", "이미지 영역", "크기 전환", "화면에 맞춤과 실제 크기 사이를 오갑니다. 맞춘 크기가 이미 100%면 200%로 확대합니다."],
        ]}
      />
    </Section>
  );
}
