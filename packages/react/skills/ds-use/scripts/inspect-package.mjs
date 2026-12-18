import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

// Read the nearest installed manifest even when package.json is private.
const [name, app = '.'] = process.argv.slice(2);
if (!/^(?:@[\w-][\w.-]*\/)?[\w-][\w.-]*$/.test(name ?? '') || process.argv.length > 4) {
  console.error('node inspect-package.mjs <패키지명> [앱 디렉터리]');
  process.exit(1);
}
let directory = resolve(app);
while (true) {
  const manifest = join(directory, 'node_modules', name, 'package.json');
  if (existsSync(manifest)) {
    const { name: installedName, version, types, typings, main, module, style, exports } =
      JSON.parse(readFileSync(manifest, 'utf8'));
    console.log(JSON.stringify({
      specifier: name, name: installedName, version, manifest: realpathSync(manifest),
      types: types ?? typings, main, module, style, exports,
    }, null, 2));
    break;
  }
  const parent = dirname(directory);
  if (parent === directory) {
    console.error(`${name} 패키지를 상위 node_modules에서 찾지 못했습니다. 앱의 의존성과 패키지 관리자를 확인하세요.`);
    process.exit(1);
  }
  directory = parent;
}
