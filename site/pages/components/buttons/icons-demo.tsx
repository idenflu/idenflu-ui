import { Box, Button, CodeBlock } from "@idenflu/idf-ui-react";
import {
  CopyIcon,
  DownloadIcon,
  PlusIcon,
  SettingsIcon,
  TrashIcon,
} from "@idenflu/idf-ui-react/icons";
import { Section } from "../../../components/Section";

export const ButtonIconsDemos = () => {
  return (
    <Section
      id="button-icons"
      title="아이콘 조합"
      description="아이콘은 문구의 의미를 보조합니다. 아이콘만 표시할 때는 iconOnly와 aria-label로 동작의 이름을 지정합니다. 이름을 툴팁으로도 보여 주려면 IconButton을 사용합니다."
    >
      <Box display="grid" gap={16} minWidth={0} data-button-icons="text">
        <h3 className="site-example-title">아이콘과 문구</h3>
        <Box display="flex" flexWrap="wrap" alignItems="center" gap={12}>
          <Button onClick={() => console.log("새로 만들기를 선택했습니다.")}>
            <PlusIcon />
            새로 만들기
          </Button>
          <Button
            variant="outline"
            onClick={() => console.log("다운로드를 선택했습니다.")}
          >
            <DownloadIcon />
            다운로드
          </Button>
        </Box>
        <CodeBlock aria-label="아이콘 조합 코드"
          code={`<Button>
  <PlusIcon />
  새로 만들기
</Button>
<Button variant="outline">
  <DownloadIcon />
  다운로드
</Button>`}
          language="jsx"
          copy
        />
      </Box>
      <Box display="grid" gap={16} minWidth={0} data-button-icons="only">
        <h3 className="site-example-title">아이콘만 표시</h3>
        <Box display="flex" flexWrap="wrap" alignItems="center" gap={12}>
          <Button
            iconOnly
            aria-label="추가"
            onClick={() => console.log("추가를 선택했습니다.")}
          >
            <PlusIcon />
          </Button>
          <Button
            variant="outline"
            iconOnly
            aria-label="다운로드"
            onClick={() => console.log("다운로드를 선택했습니다.")}
          >
            <DownloadIcon />
          </Button>
          <Button
            color="secondary"
            iconOnly
            aria-label="복사"
            onClick={() => console.log("복사를 선택했습니다.")}
          >
            <CopyIcon />
          </Button>
          <Button
            variant="ghost"
            iconOnly
            aria-label="설정 열기"
            onClick={() => console.log("설정을 선택했습니다.")}
          >
            <SettingsIcon />
          </Button>
          <Button
            color="danger"
            iconOnly
            aria-label="삭제"
            onClick={() => console.log("삭제를 선택했습니다.")}
          >
            <TrashIcon />
          </Button>
        </Box>
        <CodeBlock aria-label="아이콘 전용 버튼 코드"
          code={`<Button iconOnly aria-label="추가">
  <PlusIcon />
</Button>
<Button variant="outline" iconOnly aria-label="다운로드">
  <DownloadIcon />
</Button>
<Button color="secondary" iconOnly aria-label="복사">
  <CopyIcon />
</Button>
<Button variant="ghost" iconOnly aria-label="설정 열기">
  <SettingsIcon />
</Button>
<Button color="danger" iconOnly aria-label="삭제">
  <TrashIcon />
</Button>`}
          language="jsx"
          copy
        />
      </Box>
    </Section>
  );
};
