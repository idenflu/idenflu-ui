import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { packageName, packagePath, requireThat } from './release-plan.mjs';

const registry = 'https://npm.pkg.github.com';

export function readRegistry(token) {
  // Read dist-tags, versions, integrity and the publication clock from one packument.
  let output;
  try {
    output = execFileSync('npm', [
      'view', `${packageName}@latest`, 'version', 'versions', 'time', 'dist.integrity', 'gitHead',
      '--json', '--prefer-online', '--registry', registry,
    ], { encoding: 'utf8', env: { ...process.env, NODE_AUTH_TOKEN: token } });
  } catch (error) {
    // Only a name that was never published has no packument; permission and network errors still stop.
    if (/\bE404\b/.test(`${error.stdout ?? ''}${error.stderr ?? ''}`)) return { latest: undefined, versions: [] };
    throw error;
  }
  const data = JSON.parse(output);
  const publishedAt = data.time?.[data.version];
  requireThat(Array.isArray(data.versions) && data.versions.includes(data.version)
    && data['dist.integrity'] && Number.isFinite(Date.parse(publishedAt)), '레지스트리 게시 정보를 확인할 수 없습니다.');
  return { latest: data.version, versions: data.versions, integrity: data['dist.integrity'], gitHead: data.gitHead, publishedAt };
}

export function validatePackage(folder, archive) {
  const component = join(folder, packagePath);
  const npm = (cwd, args, extra = {}) => execFileSync('npm', args, {
    cwd, stdio: 'inherit', env: { ...process.env, ...extra },
  });
  npm(folder, ['run', 'check:changelog']);
  npm(component, ['ci']);
  npm(folder, ['run', 'test:package-isolation', '--', '--release'], { RELEASE_TARBALL: archive });
}

export function githubServices(repo, token) {
  const api = async (path, body) => {
    const response = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    if (response.status === 404 && path.startsWith('releases/tags/')) return null;
    requireThat(response.ok, `GitHub API ${response.status} — ${path}`);
    return response.json();
  };
  return {
    registry: () => readRegistry(token),
    async quality(sha) {
      const result = await api(`actions/workflows/quality.yml/runs?branch=main&head_sha=${sha}&per_page=10`);
      const run = result.workflow_runs.find(item => item.head_sha === sha && item.head_branch === 'main'
        && ['push', 'workflow_dispatch'].includes(item.event));
      requireThat(run?.conclusion === 'success', `main ${sha}의 품질 검사 성공을 먼저 확인하세요.`);
    },
    validate: validatePackage,
    publish(archive) {
      // Send the exact bytes verified in the consumer. Never rebuild during publication.
      execFileSync('npm', ['publish', archive, '--ignore-scripts', '--tag', 'latest', '--registry', registry], {
        stdio: 'inherit', env: { ...process.env, NODE_AUTH_TOKEN: token },
      });
    },
    release: tag => api(`releases/tags/${encodeURIComponent(tag)}`),
    createRelease: (tag, body) => api('releases', { tag_name: tag, name: tag, body, draft: false, prerelease: false }),
  };
}
