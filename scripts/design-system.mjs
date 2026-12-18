import { readFileSync, realpathSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Read project metadata only. Commands in the profile are hints for the agent.
export function designSystem(root) {
  const base = realpathSync(root);
  const config = JSON.parse(readFileSync(join(base, 'design-system.json'), 'utf8'));
  const { paths, styleEntry } = config;
  if (!config.name || !paths || typeof paths !== 'object' || Array.isArray(paths) || !Object.keys(paths).length) {
    throw new Error('design-system.json에 name과 paths가 필요합니다.');
  }
  for (const [key, path] of Object.entries(paths)) {
    if (typeof path !== 'string' || !path || isAbsolute(path)) {
      throw new Error(`paths.${key}에 저장소 상대 경로를 지정하세요.`);
    }
    const target = relative(base, realpathSync(resolve(base, path)));
    if (target === '..' || target.startsWith('..' + sep) || isAbsolute(target)) {
      throw new Error(`paths.${key} 경로가 저장소 밖을 가리킵니다.`);
    }
  }
  const { devServer } = config;
  if (devServer !== undefined && (typeof devServer?.command !== 'string' || !devServer.command
    || typeof devServer.url !== 'string' || !/^https?:\/\//.test(devServer.url))) {
    throw new Error('devServer에는 command와 http(s) url을 지정하세요.');
  }
  const result = { ...config };
  if (paths.package) {
    const pkg = JSON.parse(readFileSync(resolve(base, paths.package), 'utf8'));
    if (styleEntry && !pkg.exports?.[styleEntry]) {
      throw new Error(`${pkg.name}에서 ${styleEntry} 공개 경로를 찾지 못했습니다.`);
    }
    result.package = { name: pkg.name, version: pkg.version };
  }
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length > 2) throw new Error('node scripts/design-system.mjs');
    console.log(JSON.stringify(designSystem(process.cwd()), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
