import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packagePath, tagName } from './release-plan.mjs';

const execFileAsync = promisify(execFile);
const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const checkVersion = (version) => {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('게시 버전 형식을 확인하세요.');
};
export const checkSource = (source) => {
  if (!/^[0-9a-f]{40}$/.test(source)) throw new Error('문서 기준 커밋 형식을 확인하세요.');
};

// What ends up in the published package. Its tests, README and check scripts do not change an install.
const shipped = ['src', 'assets', 'scripts/build.mjs', 'scripts/styles.mjs'].map((path) => `${packagePath}/${path}`);
const manifestPath = `${packagePath}/package.json`;

/**
 * Whether the package source changed between a published version's release tag and the
 * documentation commit. A release commit only sets the version, so package.json is compared
 * without it, and a documentation-only change leaves the package the same.
 */
export async function packageChanged(version, source = 'HEAD', root = project) {
  checkVersion(version);
  if (source !== 'HEAD') checkSource(source);
  const tag = tagName(version);
  const ref = `refs/tags/${tag}`;
  const git = async (...args) => (await execFileAsync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })).stdout;
  try {
    await git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`);
  } catch (error) {
    throw new Error(`게시 태그(${tag})를 찾을 수 없습니다. 태그를 함께 가져왔는지 확인하세요.`, { cause: error });
  }
  const manifest = async (commit) => {
    const { version: _, ...rest } = JSON.parse(await git('show', `${commit}:${manifestPath}`));
    return JSON.stringify(rest);
  };
  if (await manifest(ref) !== await manifest(source)) return true;
  return (await git('diff', '--name-only', ref, source, '--', ...shipped)).trim() !== '';
}

/**
 * Head markup for the docs site: the version `npm install` gives, the documentation commit and
 * whether the package source changed since that version. A development build has no version, so
 * it never records a comparison.
 */
export function publicationHead({ version, source, changed } = {}) {
  if (version !== undefined) checkVersion(version);
  if (source !== undefined) checkSource(source);
  const record = { ...(source && { source }), ...(version && changed !== undefined && { changed: Boolean(changed) }) };
  const script = Object.keys(record).length
    ? `<script type="application/json" id="idenflu-ui-publication">${JSON.stringify(record)}</script>`
    : '';
  return (version ? `<meta name="idenflu-ui-published-version" content="${version}" />` : '') + script;
}
