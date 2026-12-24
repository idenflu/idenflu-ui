import { Section } from "../../../components/Section";
import { ReferenceTable } from "../field-api-table";

export function APIReference() {
  return (
    <>
      <Section
        id="link-api"
        numbered={false}
        title="Link API"
        description="a 요소를 렌더링하고 rel, download, hrefLang 같은 HTML 속성을 그대로 전달합니다. 키보드에서는 Tab으로 포커스하고 Enter로 이동합니다."
      >
        <ReferenceTable
          label="Link 속성"
          contracts="Link"
          rows={[
            ["children", "undefined", "링크 이름입니다. 이동할 화면이나 문서를 알 수 있게 적습니다. 생략하면 render 요소의 내용을 사용합니다."],
            ["href", "render가 없으면 필수", "이동할 주소입니다. render를 지정하면 주소는 라우터 링크 요소에 적습니다."],
            ["render", "undefined", "앱의 라우터가 제공하는 링크 요소입니다. className, 이벤트와 ref를 실제 a 요소에 연결해야 합니다. 같은 이벤트는 Link와 이 요소의 처리기를 모두 실행하고, 그 밖의 속성은 Link에 지정한 값을 우선합니다."],
            ["color", "accent", "accent는 강조 색, inherit은 주변 글자색입니다. 강제 색상 모드에서는 둘 다 시스템 링크 색으로 표시합니다."],
            ["underline", "always", "always는 밑줄을 항상, hover는 마우스를 올리거나 키보드로 포커스했을 때만 표시합니다. 문장 안에서는 always를 유지합니다."],
            ["target", "undefined", "주소를 열 곳입니다. _blank이면 접근 가능한 이름 끝에 ‘(새 탭에서 열림)’을 붙입니다. 문구는 LocaleProvider의 link.opensInNewTab으로 바꿉니다. render 요소에 지정한 target에도 적용합니다."],
            ["showExternalIcon", "target이 _blank이면 true, 아니면 false", "링크 끝에 외부 링크 아이콘을 표시합니다. 아이콘은 보조 기술에 전달하지 않습니다. false로 숨겨도 _blank의 새 탭 안내는 읽습니다."],
            ["aria-label", "undefined", "보이는 글자 대신 읽을 이름입니다. 새 탭 안내를 덮어쓰므로 _blank와 함께 쓰면 이름에 직접 적습니다."],
            ["onClick", "undefined", "이동하기 전에 실행합니다. 이동하지 않고 작업만 실행할 때는 Button을 사용합니다."],
            ["ref", "undefined", "a 요소를 가리킵니다."],
          ]}
        />
      </Section>
      <Section
        id="link-styles"
        numbered={false}
        title="스타일"
        description="링크의 className이나 상위 요소에 지정합니다. 앱의 a, a:hover, a:visited 규칙은 링크의 색과 밑줄, 글자 크기를 바꾸지 않습니다."
      >
        <ReferenceTable
          label="Link 스타일"
          rows={[
            ["--ids-link-color", "CSS 변수", "--ids-text-accent", "color가 accent인 링크의 글자와 밑줄, 아이콘 색입니다. 방문한 링크도 같은 색입니다. 색이 있는 배경에 놓을 때 대비에 맞춰 바꾸거나 color에 inherit을 지정합니다."],
            ["--ids-link-color-hover", "CSS 변수", "--ids-link-color를 지정하면 그 값, 아니면 --ids-primary-hover", "color가 accent인 링크의 호버 색입니다. 호버에서는 밑줄도 1px에서 2px로 굵어집니다."],
            ["--ids-focus", "공통 CSS 변수", "테마별 Blue", "키보드 포커스 링 색입니다. 링크가 여러 줄이면 줄 전체를 감쌉니다."],
          ]}
        />
      </Section>
    </>
  );
}
