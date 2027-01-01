import * as React from "react";
import { Button, ButtonGroup, IconButton } from "@idenflu/idf-ui-react";
import { BookmarkFillIcon, BookmarkIcon } from "@idenflu/idf-ui-react/icons";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";

const layers = ["설비", "경로", "이름"] as const;

export const ButtonToggleDemos = () => {
  const [hidden, setHidden] = React.useState(true);
  const [bookmarked, setBookmarked] = React.useState(false);
  const [shown, setShown] = React.useState<readonly string[]>(["설비", "이름"]);
  const toggleLayer = (name: string) =>
    setShown((names) => names.includes(name) ? names.filter((item) => item !== name) : [...names, name]);
  return (
    <Section
      id="button-toggle"
      numbered={false}
      title="켜고 끄는 버튼"
      description="aria-pressed에 켜짐을 지정하면 선택 배경과 강조 테두리로 표시하고 스크린리더에도 상태를 알립니다. 켜고 끌 때 variant나 color를 바꾸지 않으며 버튼의 크기도 그대로입니다."
    >
      <ExampleFrame layout="center" label="켜고 끄는 버튼 코드" language="tsx" code={toggleCode}>
        <div className="site-row" data-button-toggle>
          <Button variant="outline" color="secondary" aria-pressed={hidden} onClick={() => setHidden((value) => !value)}>
            완료 항목 숨기기
          </Button>
          <IconButton label="북마크" tooltip aria-pressed={bookmarked} onClick={() => setBookmarked((value) => !value)}>
            {bookmarked ? <BookmarkFillIcon /> : <BookmarkIcon />}
          </IconButton>
          <ButtonGroup aria-label="도면에 표시할 정보">
            {layers.map((name) => (
              <Button key={name} color="secondary" aria-pressed={shown.includes(name)} onClick={() => toggleLayer(name)}>
                {name}
              </Button>
            ))}
          </ButtonGroup>
        </div>
      </ExampleFrame>
      <ul>
        <li>상태가 바뀌어도 버튼 이름은 그대로 둡니다. ‘숨기기’와 ‘표시하기’처럼 이름을 바꿔 다음 동작을 알리는 버튼에는 aria-pressed를 지정하지 않습니다.</li>
        <li>켜진 버튼이 화면의 주요 동작과 경쟁하지 않도록 secondary의 outline이나 ghost를 사용합니다.</li>
        <li>여러 값 중 하나만 고를 때는 <a className="foundation-token-link" href="#/components/segmented">Segmented</a>를, 설정을 켜고 끌 때는 <a className="foundation-token-link" href="#/components/selection">Switch</a>를 사용합니다.</li>
      </ul>
    </Section>
  );
};

const toggleCode = `import { useState } from 'react';
import { Button, ButtonGroup, IconButton } from '@idenflu/idf-ui-react';
import { BookmarkFillIcon, BookmarkIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

const layers = ['설비', '경로', '이름'];

export function ToggleButtons() {
  const [hidden, setHidden] = useState(true);
  const [bookmarked, setBookmarked] = useState(false);
  const [shown, setShown] = useState(['설비', '이름']);
  const toggleLayer = (name: string) =>
    setShown(names => names.includes(name) ? names.filter(item => item !== name) : [...names, name]);
  return <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
    <Button variant="outline" color="secondary" aria-pressed={hidden}
      onClick={() => setHidden(value => !value)}>완료 항목 숨기기</Button>
    <IconButton label="북마크" tooltip aria-pressed={bookmarked}
      onClick={() => setBookmarked(value => !value)}>
      {bookmarked ? <BookmarkFillIcon /> : <BookmarkIcon />}
    </IconButton>
    <ButtonGroup aria-label="도면에 표시할 정보">
      {layers.map(name => (
        <Button key={name} color="secondary" aria-pressed={shown.includes(name)}
          onClick={() => toggleLayer(name)}>{name}</Button>
      ))}
    </ButtonGroup>
  </div>;
}`;
