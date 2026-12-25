import * as React from 'react';
import { Tabs, type TabsCloseScope, type TabsMenuItem, type TabsProps } from '../dist/index.js';

const items: TabsProps['items'] = [{ value: 'a', label: 'A', content: 'A', closable: true }];
const menuItems: readonly TabsMenuItem[] = [
  { value: 'copy', label: <b>탭 주소 복사</b>, onSelect: (selectedTab: string | null) => selectedTab },
  { value: 'reload', label: '새로 고침', disabled: true, onSelect: () => {} },
];

<Tabs label="업무" items={items} menuItems={menuItems} onCloseMany={(values: string[], scope: TabsCloseScope) => [values, scope]} />;
<Tabs label="업무" items={items} menuItems={[]} onCloseMany={(values) => values.join()} showAllTabsButton={false} />;

// @ts-expect-error An action needs something to run.
<Tabs label="업무" items={items} menuItems={[{ value: 'copy', label: '복사' }]} />;
// @ts-expect-error The selected tab can be missing.
<Tabs label="업무" items={items} menuItems={[{ value: 'copy', label: '복사', onSelect: (selectedTab: string) => selectedTab }]} />;
// @ts-expect-error Only the two scopes in the menu exist.
const scope: TabsCloseScope = 'right';
void scope;
