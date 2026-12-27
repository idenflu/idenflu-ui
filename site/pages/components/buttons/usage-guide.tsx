import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@idenflu/idf-ui-react";
import { Section } from "../../../components/Section";

const variantGuide = [
  ["default", "화면이나 대화상자에서 가장 중요한 동작", "저장, 등록, 조회. 한 영역에 하나만 둡니다."],
  ["soft", "채운 버튼 옆에서 다음으로 자주 쓰는 동작", "임시 저장, 다음 항목 추가. 선택된 행처럼 배경이 칠해진 곳에서는 outline을 사용합니다."],
  ["outline", "주요 동작과 함께 놓는 보조 동작", "취소, 내보내기. 입력창과 나란히 놓거나 버튼의 경계가 보여야 할 때도 사용합니다."],
  ["ghost", "여러 번 반복되거나 눈에 덜 띄어야 하는 동작", "표의 행 동작, 도구 모음, 더보기."],
  ["text", "문장이나 목록 안에 두는 짧은 동작", "다시 시도, 모두 지우기. 여백과 배경이 없으므로 따로 놓는 주요 동작에는 사용하지 않습니다."],
] as const;

export const ButtonUsageGuide = () => (
  <Section
    id="button-usage-guide"
    numbered={false}
    title="사용 기준"
    description="현재 화면에서 저장·삭제·조회 같은 동작을 실행할 때 Button을 사용합니다. 외형은 동작의 중요도에 맞춰 고릅니다."
  >
    <Table scrollLabel="Button 외형 선택 기준">
      <TableHeader>
        <TableRow>
          <TableHeaderCell scope="col" style={{ whiteSpace: "nowrap" }}>variant</TableHeaderCell>
          <TableHeaderCell scope="col">사용할 동작</TableHeaderCell>
          <TableHeaderCell scope="col">예와 주의점</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {variantGuide.map(([variant, action, example]) => (
          <TableRow key={variant}>
            <TableHeaderCell scope="row" style={{ whiteSpace: "nowrap" }}><code>{variant}</code></TableHeaderCell>
            <TableCell>{action}</TableCell>
            <TableCell>{example}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
    <ul>
      <li>color는 동작의 성격에 맞춥니다. 주요 동작은 primary, 취소와 보조 동작은 secondary, 삭제처럼 되돌리기 어려운 동작은 danger를 사용합니다. secondary는 default와 soft의 모양이 같으므로 더 약하게 표시하려면 outline이나 ghost를 고릅니다.</li>
      <li>켜고 끄는 버튼은 secondary의 outline이나 ghost에 aria-pressed를 지정합니다. 상태에 따라 variant를 바꾸지 않습니다. <a className="foundation-token-link" href="#/components/buttons?section=button-toggle-title">켜고 끄는 버튼</a></li>
      <li>주소가 있는 화면으로 이동할 때는 <a className="foundation-token-link" href="#/components/buttons?section=button-link-title">ButtonLink</a>를, 문장이나 표 안에서 이동할 때는 <a className="foundation-token-link" href="#/components/link">Link</a>를, 아이콘만 표시할 때는 <a className="foundation-token-link" href="#/components/icon-button">IconButton</a>을 사용합니다.</li>
      <li>관련 있는 버튼을 붙여 배치할 때는 <a className="foundation-token-link" href="#/components/button-group">ButtonGroup</a>을, 여러 값 중 하나를 고를 때는 <a className="foundation-token-link" href="#/components/segmented">Segmented</a>를 사용합니다.</li>
    </ul>
  </Section>
);
