import { Box, Button, IconButton } from "@idenflu/idf-ui-react";
import {
  CopyIcon,
  DownloadIcon,
  PlusIcon,
  SettingsIcon,
  TrashIcon,
} from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

export const ButtonIconsDemos = () => {
  return (
    <Section
      id="button-icons"
      title="아이콘 조합"
      description="아이콘은 문구의 의미를 보조합니다. 글자가 있는 동작에는 Button을, 아이콘만 표시하는 동작에는 툴팁 유무와 관계없이 IconButton을 사용합니다."
    >
      <Box display="grid" gap={16} minWidth={0} data-button-icons="text">
        <h3 className="site-example-title">아이콘과 문구</h3>
        <ExampleFrame
          layout="center"
          label="아이콘 조합 코드"
          language="jsx"
          code={`<Button>
  <PlusIcon />
  새로 만들기
</Button>
<Button variant="outline" color="secondary">
  <DownloadIcon />
  다운로드
</Button>
<Button variant="soft">
  <PlusIcon />
  새 프로젝트
</Button>`}
        >
          <Box display="flex" flexWrap="wrap" alignItems="center" gap={12}>
            <Button onClick={() => console.log("새로 만들기를 선택했습니다.")}>
              <PlusIcon />
              새로 만들기
            </Button>
            <Button
              variant="outline"
              color="secondary"
              onClick={() => console.log("다운로드를 선택했습니다.")}
            >
              <DownloadIcon />
              다운로드
            </Button>
            <Button
              variant="soft"
              onClick={() => console.log("새 프로젝트를 선택했습니다.")}
            >
              <PlusIcon />
              새 프로젝트
            </Button>
          </Box>
        </ExampleFrame>
      </Box>
      <Box display="grid" gap={16} minWidth={0} data-button-icons="only">
        <h3 className="site-example-title">아이콘만 표시</h3>
        <p className="site-caption">
          IconButton의 label은 필수이며 버튼의 이름이 됩니다. 기본 외형이
          ghost·secondary이므로 Button과 같은 외형이 필요하면 variant와 color를
          지정합니다. 기존 Button의 iconOnly와 aria-label·aria-labelledby도 계속
          사용할 수 있습니다.{" "}
          <a className="foundation-token-link" href="#/components/icon-button?section=icon-button-sizes-title">
            IconButton 예제
          </a>
        </p>
        <ExampleFrame
          layout="center"
          label="아이콘 전용 버튼 코드"
          language="jsx"
          code={`<IconButton variant="default" color="primary" label="추가">
  <PlusIcon />
</IconButton>
<IconButton variant="outline" color="primary" label="다운로드">
  <DownloadIcon />
</IconButton>
<IconButton variant="default" label="복사">
  <CopyIcon />
</IconButton>
<IconButton color="primary" label="설정 열기">
  <SettingsIcon />
</IconButton>
<IconButton variant="default" color="danger" label="삭제">
  <TrashIcon />
</IconButton>`}
        >
          <Box display="flex" flexWrap="wrap" alignItems="center" gap={12}>
            <IconButton
              variant="default"
              color="primary"
              label="추가"
              onClick={() => console.log("추가를 선택했습니다.")}
            >
              <PlusIcon />
            </IconButton>
            <IconButton
              variant="outline"
              color="primary"
              label="다운로드"
              onClick={() => console.log("다운로드를 선택했습니다.")}
            >
              <DownloadIcon />
            </IconButton>
            <IconButton
              variant="default"
              label="복사"
              onClick={() => console.log("복사를 선택했습니다.")}
            >
              <CopyIcon />
            </IconButton>
            <IconButton
              color="primary"
              label="설정 열기"
              onClick={() => console.log("설정을 선택했습니다.")}
            >
              <SettingsIcon />
            </IconButton>
            <IconButton
              variant="default"
              color="danger"
              label="삭제"
              onClick={() => console.log("삭제를 선택했습니다.")}
            >
              <TrashIcon />
            </IconButton>
          </Box>
        </ExampleFrame>
      </Box>
    </Section>
  );
};
