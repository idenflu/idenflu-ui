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

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

// fetch reports DNS, socket and TLS failures only as "fetch failed"; the cause names the error.
export function describeFailure(error) {
  const { cause } = error;
  const detail = cause && [cause.code, cause.message].filter(Boolean).join(': ');
  return detail ? `${error.message} (${detail})` : error.message;
}

// Network errors, 5xx and rate limits are transient. Other 4xx responses stop immediately.
export async function withRetry(task, { attempts = 4, wait = pause, log = console.log } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await task(attempt);
    } catch (error) {
      if (!error.retryable || attempt >= attempts) throw error;
      const delay = Math.min(error.retryAfter ?? 2000 * 2 ** (attempt - 1), 60000);
      log(`${error.message} · ${delay / 1000}초 후 다시 시도합니다 (${attempt}/${attempts - 1})`);
      await wait(delay);
    }
  }
}

export function githubServices(repo, token, { wait, log } = {}) {
  const send = async (path, body) => {
    let response, data;
    try {
      response = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
        method: body ? 'POST' : 'GET',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(30000),
      });
      if (response.ok) data = await response.json();
    } catch (error) {
      throw Object.assign(new Error(`GitHub API 요청 실패 — ${path} · ${describeFailure(error)}`, { cause: error }),
        { retryable: true });
    }
    if (response.status === 404 && path.startsWith('releases/tags/')) return null;
    if (response.ok) return data;
    const { status, headers } = response;
    // GitHub reports a secondary rate limit as 429, or as 403 with Retry-After.
    const limited = status === 429 || status === 403 && headers.has('retry-after');
    const seconds = Number(headers.get('retry-after'));
    throw Object.assign(new Error(`GitHub API ${status} — ${path}`), {
      retryable: limited || status >= 500,
      retryAfter: limited && Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : undefined,
    });
  };
  const options = { wait, log };
  const api = (path, body) => withRetry(() => send(path, body), options);
  const releasePath = tag => `releases/tags/${encodeURIComponent(tag)}`;
  const qualityRun = async sha => {
    const result = await api(`actions/workflows/quality.yml/runs?branch=main&head_sha=${sha}&per_page=10`);
    return result.workflow_runs.find(item => item.head_sha === sha && item.head_branch === 'main'
      && ['push', 'workflow_dispatch'].includes(item.event));
  };
  return {
    registry: () => readRegistry(token),
    qualityRun,
    async quality(sha) {
      const run = await qualityRun(sha);
      requireThat(run?.conclusion === 'success', `main ${sha}의 품질 검사 성공을 먼저 확인하세요.`);
    },
    mainSha: async () => (await api('git/ref/heads/main')).object.sha,
    validate: validatePackage,
    publish(archive) {
      // Send the exact bytes verified in the consumer. Never rebuild during publication.
      execFileSync('npm', ['publish', archive, '--ignore-scripts', '--tag', 'latest', '--registry', registry], {
        stdio: 'inherit', env: { ...process.env, NODE_AUTH_TOKEN: token },
      });
    },
    release: tag => api(releasePath(tag)),
    // A lost response may hide a created release, so look it up before sending the request again.
    createRelease: (tag, body) => withRetry(async attempt => (attempt > 1 && await send(releasePath(tag)))
      || send('releases', { tag_name: tag, name: tag, body, draft: false, prerelease: false }), options),
  };
}
