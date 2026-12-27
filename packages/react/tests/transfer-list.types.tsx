import * as React from 'react';
import { LocaleProvider, TransferList, type TransferListClassNames, type TransferListItem, type TransferListProps } from '../dist/index.js';

const items = [
  { value: 'name', label: '거래처명', disabled: true },
  { value: 'amount', label: '금액', description: '부가세 포함' },
] as const satisfies readonly TransferListItem[];
const classNames: TransferListClassNames = { label: 'label', list: 'list', item: 'item', helperText: 'help', error: 'error' };
const controlled: TransferListProps = { items, label: '열', value: ['name'], onValueChange: value => value.push('amount') };

<TransferList ref={React.createRef<HTMLFieldSetElement>()} {...controlled} classNames={classNames} data-testid="columns" />;
<TransferList items={items} label={<b>열</b>} defaultValue={['name']} name="columns" required requiredMark={false} readOnly size="sm" searchable={false} reorderable={false} sourceLabel="숨긴 열" targetLabel="표시할 열" />;
<LocaleProvider messages={{ transferList: { add: '넣기' } }}><TransferList {...controlled} /></LocaleProvider>;

// @ts-expect-error items are required.
<TransferList label="열" />;
// @ts-expect-error the group needs a name.
<TransferList items={items} />;
// @ts-expect-error labels are searched, so they are text.
<TransferList label="열" items={[{ value: 'a', label: <b>가</b> }]} />;
// @ts-expect-error the value is a list.
<TransferList label="열" items={items} value="name" />;
// @ts-expect-error className is the root, so there is no root key.
<TransferList label="열" items={items} classNames={{ root: 'root' }} />;
