import * as React from 'react';
import { Chip, Segmented } from '@idenflu/idf-ui-react';
import { StarIcon, UserSettingsIcon, EditIcon, VisibilityIcon, ShieldCheckIcon, ShieldOffIcon, UserLockIcon, ShieldAlertIcon } from '@idenflu/idf-ui-react/icons';
import { Icon } from '@idenflu/idf-ui-react/icons/dynamic';
import type { IconName } from '@idenflu/idf-ui-react/icons/names';
import {Section} from '../../../components/Section';

const accessIcons:readonly {name:IconName;label:string}[]=[
  {name:'key',label:'접근 키·자격 증명'}, {name:'shield',label:'권한·정책'},
  {name:'shield-off',label:'접근 거부'}, {name:'shield-alert',label:'권한 확인 필요'},
  {name:'user-check',label:'승인된 사용자'}, {name:'user-lock',label:'계정 잠금'},
  {name:'user-settings',label:'역할 관리'}, {name:'user',label:'역할·멤버 정보'},
  {name:'hierarchy',label:'조직·권한 상속'}, {name:'star',label:'소유자'},
];
export function AccessIconDemos() {
  const [size,setSize]=React.useState('18');
  return <Section id="access-role-icons" title="권한과 역할 아이콘 10종" description="역할은 사용자의 책임을, 접근 상태는 허용·거부·잠금을 나타냅니다. 같은 아이콘에 두 의미를 섞지 않고 이름과 함께 표시합니다.">
    <Segmented label="권한 아이콘 크기" value={size} onValueChange={setSize} options={[14,16,18,20].map(value=>({value:String(value),label:`${value}px`}))} />
    <ul className="site-icon-expansion-list">{accessIcons.map(item=><li key={item.name}><Icon name={item.name} size={Number(size)} /><code>{item.name}</code><span className="site-caption">{item.label}</span></li>)}</ul>
    <div className="site-row" role="group" aria-label="역할 표시 예시">
      <Chip><StarIcon />소유자</Chip><Chip><UserSettingsIcon />관리자</Chip><Chip><EditIcon />편집자</Chip><Chip><VisibilityIcon />뷰어</Chip>
    </div>
    <div className="site-row" role="group" aria-label="접근 상태 예시">
      <Chip color="success"><ShieldCheckIcon />허용</Chip><Chip color="danger"><ShieldOffIcon />접근 거부</Chip><Chip><UserLockIcon />계정 잠금</Chip><Chip color="warning"><ShieldAlertIcon />권한 확인</Chip>
    </div>
    <p className="site-caption">인물과 보조 기호가 함께 있는 아이콘은 16px 이상을 권장합니다. 상태와 역할 이름을 함께 표시하세요.</p>
  </Section>;
}
