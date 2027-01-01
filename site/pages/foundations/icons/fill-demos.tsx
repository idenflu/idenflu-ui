import { Chip } from '@idenflu/idf-ui-react';
import { CheckCircleFillIcon, WarningFillIcon, BanFillIcon, PauseCircleFillIcon } from '@idenflu/idf-ui-react/icons';
import { Icon } from '@idenflu/idf-ui-react/icons/dynamic';
import { ExampleFrame } from '../../../components/ExampleFrame';
import { Section } from '../../../components/Section';
import { fillIconNames } from '@idenflu/idf-ui-react/icons/names';
import { fillIconGroups } from './icon-catalog';

const comparedSizes = [16, 24] as const;

const fillCode = `import { useState } from 'react';
import { Chip, IconButton } from '@idenflu/idf-ui-react';
import { BookmarkFillIcon, BookmarkIcon, CheckCircleFillIcon, BanFillIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

export function FillIconExample() {
  const [bookmarked, setBookmarked] = useState(false);
  return <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
    <IconButton label="북마크" variant="outline" aria-pressed={bookmarked}
      onClick={() => setBookmarked(value => !value)}>
      {bookmarked ? <BookmarkFillIcon /> : <BookmarkIcon />}
    </IconButton>
    <Chip color="success" variant="fill"><CheckCircleFillIcon />승인 완료</Chip>
    <Chip color="danger" variant="fill"><BanFillIcon />접근 차단</Chip>
  </div>;
}`;

export function FillIconDemos() {
  return <Section id="icon-fill-variants" title={`Outline과 Fill ${fillIconNames.length}종`} description="기본 상태에는 Outline을, 선택하거나 강조할 때 같은 이름의 Fill을 사용합니다. 16px과 24px에서 같은 색으로 두 형태를 비교할 수 있습니다.">
    <ExampleFrame language="tsx" label="Fill 아이콘 예제 코드" code={fillCode}>
      <div className="site-icon-expansion-groups">
        {fillIconGroups.map(group => <section className="site-icon-expansion-group" key={group.id} aria-label={group.label}>
          <header><h3 className="site-example-title">{group.label}</h3><p className="site-caption">{group.usage}</p></header>
          <ul className="site-icon-pairs">{group.names.map(name => <li key={name}>
            <code>{name}</code>
            <div className="site-icon-pair">
              <span><span className="site-icon-variant-pair">{comparedSizes.map(size => <Icon key={size} name={name} size={size} />)}</span><small>Outline</small></span>
              <span><span className="site-icon-variant-pair">{comparedSizes.map(size => <Icon key={size} name={name} variant="fill" size={size} />)}</span><small>Fill</small></span>
            </div>
          </li>)}</ul>
        </section>)}
      </div>
      <div className="site-row" role="group" aria-label="Fill 강조 예시">
        <Chip color="success" variant="fill"><CheckCircleFillIcon />승인 완료</Chip>
        <Chip color="warning"><WarningFillIcon />확인 필요</Chip>
        <Chip color="danger" variant="fill"><BanFillIcon />접근 차단</Chip>
        <Chip><PauseCircleFillIcon />보류</Chip>
      </div>
    </ExampleFrame>
    <ul className="site-caption">
      <li>메뉴에서는 현재 위치의 항목에만 Fill을 사용합니다. 알림 메뉴의 선택은 bell의 Fill로, 읽지 않은 알림은 bell-dot으로 구분합니다.</li>
      <li>상태를 강조할 때는 상태 문구와 함께 사용합니다. 대기의 circle-dashed와 진행·검토 중의 circle-dot은 점선과 점을 구분하도록 Outline을 유지합니다.</li>
      <li>북마크를 채워 표시할 때는 BookmarkFillIcon을 사용합니다. 동적 Icon에서 variant="fill"을 지정할 수 있는 이름은 FillIconName으로 확인합니다.</li>
    </ul>
  </Section>;
}
