export type DocumentAddress = {path:string; section?:string; playgroundProps?:string};

// Keep the editor's encoded settings through route normalization and lazy page loading.
// Only the targeted editor can validate option names and values against its controls.
const isPlayground = (section?:string) => !!section && /-playground(?:-title)?$/.test(section);

/** The hash owns the document route; its query keeps a shareable section target. */
export function parseDocumentHash(hash:string):DocumentAddress {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?', 2);
  const params = new URLSearchParams(query);
  const section = params.get('section') || undefined;
  const playgroundProps = isPlayground(section) && params.get('props');
  return {
    path:path.replace(/\/+$/, '') || 'overview',
    ...(section ? {section} : {}),
    ...(playgroundProps ? {playgroundProps} : {}),
  };
}

export function documentHref(path:string, section?:string, playgroundProps?:string) {
  if (!section) return `#/${path}`;
  const params = new URLSearchParams({section});
  if (isPlayground(section) && playgroundProps) params.set('props',playgroundProps);
  return `#/${path}?${params}`;
}

/**
 * Numbered section IDs stay stable for shared links. When an explicit ID already uses
 * a generated name, such as an example kept at its old address, that element keeps
 * the name and the colliding heading gets a suffix instead of renumbering every later
 * section.
 */
export function uniqueSectionId(candidate:string, heading:unknown, root:{getElementById(id:string):unknown}) {
  let id = candidate;
  for (let suffix = 2; root.getElementById(id) && root.getElementById(id) !== heading; suffix += 1) {
    id = `${candidate}-${suffix}`;
  }
  return id;
}

export type DocumentSection = {id:string; title:string};
export function groupDocumentSections(sections:DocumentSection[]) {
  // Usage guidance stays between the first example and the others, as in the document.
  const groups = [
    {title:'사용법', sections:[] as DocumentSection[]},
    {title:'React API', sections:[] as DocumentSection[]},
    {title:'동작과 스타일', sections:[] as DocumentSection[]},
    {title:'코드', sections:[] as DocumentSection[]},
  ];
  for (const section of sections) {
    const title = section.title;
    const index = /React 사용 예시/.test(title) ? 3
      : /속성|타입|이벤트|API/.test(title) || section.id === 'data-grid-toolbar-title' ? 1
      : /키보드|스타일|동작[· ]|접근성|재사용 후보/.test(title) ? 2 : 0;
    groups[index].sections.push(section);
  }
  return groups.filter(group => group.sections.length);
}
