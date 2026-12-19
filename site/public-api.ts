import metadata from './public-api.generated.json';

export type APIContract = keyof typeof metadata.contracts;
export type APIContracts = APIContract | readonly APIContract[];
export type APIPropertyRow = readonly [name: string, initial: string, description: string];
/** A row whose default and description come from the prop's TSDoc, the same text as the IDE help. */
export type SourceDocumentedRow = readonly [name: string];

type APIEntry = {type: string; optional: boolean; source?: 'package' | 'inherited'; description?: string; defaultValue?: string};

/** Types are generated from the package declarations; [name, default, description] rows keep editorial prose. */
export function publicAPIType(contracts: APIContracts, names: string): string {
  const contractNames = typeof contracts === 'string' ? [contracts] : contracts;
  const propertyNames = names.split('/').map(name => name.trim());
  const groups = new Map<string, {contract: string; property: string}[]>();
  for (const property of propertyNames) {
    let found = false;
    for (const contract of contractNames) {
      const properties = metadata.contracts[contract] as Record<string, {type: string; optional: boolean}>;
      const entry = properties[property];
      if (!entry) continue;
      found = true;
      if (!groups.has(entry.type)) groups.set(entry.type, []);
      groups.get(entry.type)!.push({contract, property});
    }
    if (!found) throw new Error(`Unknown public API property: ${contractNames.join(' / ')}.${property}`);
  }
  if (groups.size === 1) return groups.keys().next().value!;
  return [...groups].map(([type, matches]) => {
    const properties = [...new Set(matches.map(match => match.property))];
    const components = [...new Set(matches.map(match => match.contract))];
    const labels = [
      components.length < contractNames.length ? components.join(' / ') : '',
      properties.length < propertyNames.length ? properties.join(' / ') : '',
    ].filter(Boolean);
    return `${labels.join('.')}: ${type}`;
  }).join('; ');
}

/**
 * Default and description for a [name] row. npm run check:api already rejects rows without
 * TSDoc and shared rows whose comments differ; this keeps an empty cell from ever rendering.
 */
export function publicAPIDocs(contracts: APIContracts, name: string): readonly [initial: string, description: string] {
  const contractNames = typeof contracts === 'string' ? [contracts] : contracts;
  const entries = contractNames
    .map(contract => (metadata.contracts[contract] as Record<string, APIEntry>)[name])
    .filter((entry): entry is APIEntry => entry !== undefined);
  const [first] = entries;
  if (!first?.description || (first.optional && !first.defaultValue)) throw new Error(`No TSDoc description for ${contractNames.join(' / ')}.${name}`);
  if (entries.some(entry => entry.description !== first.description || entry.defaultValue !== first.defaultValue || entry.optional !== first.optional)) {
    throw new Error(`TSDoc differs between ${contractNames.join(' / ')} for ${name}`);
  }
  return [first.optional ? first.defaultValue! : '필수', first.description];
}

export const publicAPINote = '타입은 패키지의 공개 선언에서 생성합니다. undefined를 포함한 선택 속성은 생략할 수 있습니다. 기본값과 동작 설명은 문서에서 관리합니다.';
export const sourceDocumentedAPINote = '타입은 패키지의 공개 선언에서 생성합니다. undefined를 포함한 선택 속성은 생략할 수 있습니다. 패키지가 선언한 속성의 기본값과 설명은 IDE 도움말과 같은 소스 주석에서 가져오고, React에서 상속한 HTML 속성은 문서에서 설명합니다.';
