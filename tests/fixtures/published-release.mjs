import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { packageSurface } from '../../scripts/publication.mjs';
import { repositoryRoot as project } from '../../site/scripts/runtime.mjs';

const packageRoot = resolve(project, 'packages/react');
const read = async (file) => {
  try {
    return await readFile(resolve(packageRoot, file), 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return undefined;
    throw error;
  }
};

/**
 * The idf-ui-react-v0.17.1 tag as #70 compares it with this checkout: package.json exports no
 * ./tokens.json and the selection entry exports no groups. The tag reader's parser reads these
 * files, so the fixture follows the checkout for everything else.
 */
export function surfaceAtVersion0171() {
  return packageSurface(async (file) => {
    const text = await read(file);
    if (file === 'package.json') {
      const manifest = JSON.parse(text);
      if (!manifest.exports['./tokens.json']) throw new Error('package.json에 ./tokens.json 경로가 없습니다.');
      delete manifest.exports['./tokens.json'];
      return JSON.stringify(manifest);
    }
    if (file === 'src/components/selection/index.ts') {
      const withoutGroups = text.replace(/export\s*\{[^}]*\}\s*from\s*["']\.\/SelectionGroup["'];?\s*/, '');
      if (withoutGroups === text) throw new Error('선택 진입점에서 SelectionGroup export를 찾을 수 없습니다.');
      return withoutGroups;
    }
    return text;
  });
}
