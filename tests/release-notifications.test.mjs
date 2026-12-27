import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { message, notify } from '../scripts/notify-google-chat.mjs';

const sha = 'a'.repeat(40);
const env = {
  GITHUB_RUN_ID: '54321', GITHUB_RUN_NUMBER: '21',
  GOOGLE_CHAT_WEBHOOK_URL: 'https://chat.googleapis.com/v1/spaces/test/messages?key=fake&token=not-a-secret',
};
const pages = { ...env, SOURCE_RESULT: 'success', BUILD_RESULT: 'success', DEPLOY_RESULT: 'success', DEPLOY_SHA: sha };
const release = { version: '0.22.0', previous: '0.21.0', source: sha, changes: ['필드 <label> & 설명'] };
const react = { ...env, PUBLISH_RESULT: 'success', RELEASE_SUMMARY: JSON.stringify(release) };
const links = payload => payload.cardsV2[0].card.sections.at(-1).widgets.at(-1).buttonList.buttons
  .map(item => item.onClick.openLink.url);

test('the quality workflow reports failed main checks once, without running the notifier on PRs', async () => {
  const workflow = await readFile(new URL('../.github/workflows/quality.yml', import.meta.url), 'utf8');
  const job = workflow.split('\n  notify:\n')[1];
  assert.match(job, /needs: \[verify, visual\]/);
  assert.match(job, /github\.repository == 'idenflu\/idenflu-ui' && github\.ref == 'refs\/heads\/main'/);
  assert.match(job, /github\.event_name == 'push' \|\| github\.event_name == 'workflow_dispatch'/);
  assert.match(job, /!cancelled\(\) && \(needs\.verify\.result == 'failure' \|\| needs\.visual\.result == 'failure'\)/);
  assert.match(job, /VERIFY_RESULT: .*needs\.verify\.result/);
  assert.match(job, /VISUAL_RESULT: .*needs\.visual\.result/);
  assert.match(job, /node scripts\/notify-google-chat\.mjs quality/);
});

test('a quality failure links the blocked commit and the quality run, even when Pages never starts', async () => {
  for (const [verify, visual, failed] of [
    ['failure', 'success', ['verify']], ['success', 'failure', ['visual']],
    ['failure', 'failure', ['verify', 'visual']], ['failure', 'skipped', ['verify']],
  ]) {
    const sent = [];
    await notify('quality', { ...env, GITHUB_SHA: sha, VERIFY_RESULT: verify, VISUAL_RESULT: visual }, async (_, options) => {
      sent.push(JSON.parse(options.body));
      return new Response();
    });
    assert.equal(sent.length, 1);
    const [card] = sent;
    assert.match(card.fallbackText, /품질 검사.*실패.*Pages 배포 중단/);
    assert.deepEqual(card.fallbackText.match(/verify|visual/g), failed);
    assert.ok(JSON.stringify(card).includes(`https://github.com/idenflu/idenflu-ui/commit/${sha}`));
    assert.deepEqual(links(card), ['https://github.com/idenflu/idenflu-ui/actions/runs/54321']);
  }
});

test('quality success, cancellation and skips send nothing, and a missing webhook is visible in Actions', async () => {
  for (const result of ['success', 'skipped', 'cancelled']) {
    await notify('quality', { ...env, VERIFY_RESULT: result, VISUAL_RESULT: 'success' }, () => assert.fail());
  }
  const result = spawnSync(process.execPath, ['scripts/notify-google-chat.mjs', 'quality'], {
    env: { VERIFY_RESULT: 'failure' }, encoding: 'utf8',
  });
  assert.equal(result.status, 0);
  assert.match(result.stderr, /::warning::GOOGLE_CHAT_WEBHOOK_URL/);
});

test('Pages shows one compact, numbered row per commit below the status section', () => {
  const commits = [...'abcde'].map((letter, i) => [letter.repeat(40), '작성자', `변경 ${i + 1}`]);
  const payload = message('pages', pages, () => commits);
  const { header, sections, sectionDividerStyle } = payload.cardsV2[0].card;
  assert.equal(header.title, '✅ Idenflu UI · GitHub Pages 배포');
  assert.equal(header.subtitle, 'idenflu/idenflu-ui · main · 실행 #21');
  assert.equal(payload.fallbackText, '✅ Idenflu UI · GitHub Pages 배포 · 성공 · aaaaaaa');
  assert.equal(sectionDividerStyle, 'SOLID_DIVIDER');
  assert.equal(sections.length, 2);
  const [status, history] = sections;
  assert.equal(status.widgets.length, 1);
  assert.equal(status.widgets[0].decoratedText.topLabel, '배포 상태');
  assert.match(status.widgets[0].decoratedText.text, /#188038.*성공/);
  assert.equal(history.header, '배포 기준 최근 커밋 · 5개');
  assert.equal(history.widgets.length, 6);
  for (const [i, [id, author, subject]] of commits.entries()) {
    assert.deepEqual(history.widgets[i].decoratedText, {
      text: `커밋 ${i + 1} · <a href="https://github.com/idenflu/idenflu-ui/commit/${id}">${id.slice(0, 7)}</a> · ${author}`,
      bottomLabel: subject,
      wrapText: true,
    });
  }
  assert.ok(history.widgets.at(-1).buttonList);
});

test('Pages uses the selected commit, escapes text and links the deployed site, history and run', () => {
  const card = message('pages', { ...pages, GITHUB_SHA: 'b'.repeat(40) }, source => {
    assert.equal(source, sha);
    return [[sha, '<user>', 'A & B' + '가'.repeat(200)]];
  });
  assert.match(card.fallbackText, /성공.*aaaaaaa/);
  assert.match(JSON.stringify(card), /&lt;user&gt;.*A &amp; B.*…/);
  assert.deepEqual(links(card), [
    'https://idenflu.github.io/idenflu-ui/',
    `https://github.com/idenflu/idenflu-ui/commits/${sha}`,
    'https://github.com/idenflu/idenflu-ui/actions/runs/54321',
  ]);
});

test('Pages reports the failed stage even when the deploy job was skipped', () => {
  const skipped = { ...env, SOURCE_RESULT: 'success', BUILD_RESULT: 'skipped', DEPLOY_RESULT: 'skipped' };
  assert.equal(message('pages', skipped), undefined);
  for (const [name, label] of [['SOURCE_RESULT', '배포 대상 확인'], ['BUILD_RESULT', '문서 빌드'], ['DEPLOY_RESULT', 'Pages 배포']]) {
    const payload = message('pages', { ...skipped, [name]: 'failure' });
    assert.ok(payload.fallbackText.includes(label + ' 실패'));
    const { header, sections } = payload.cardsV2[0].card;
    assert.equal(header.title, '❌ Idenflu UI · GitHub Pages 배포');
    assert.match(sections[0].widgets[0].decoratedText.text, /#d93025.*실패/);
    assert.equal(sections[1].header, undefined);
    assert.ok(sections[1].widgets[0].buttonList);
  }
});

test('React links the actual package and release and escapes the release notes', () => {
  const card = message('react', react);
  const { header, sections } = card.cardsV2[0].card;
  assert.equal(header.title, '✅ Idenflu UI · React 패키지 게시');
  const status = sections[0].widgets[0].decoratedText;
  assert.equal(status.topLabel, '게시 상태');
  assert.match(status.text, /#188038.*성공.*원본 main.*aaaaaaa/);
  assert.equal(status.bottomLabel, '@idenflu/idf-ui-react · 0.21.0 → 0.22.0');
  assert.equal(sections[1].header, '주요 변경');
  assert.equal(sections[1].widgets[0].decoratedText.text, '• 필드 &lt;label&gt; &amp; 설명');
  assert.match(card.fallbackText, /성공.*0\.21\.0 → 0\.22\.0/);
  assert.match(JSON.stringify(card), /필드 &lt;label&gt; &amp; 설명/);
  assert.deepEqual(links(card), [
    'https://github.com/orgs/idenflu/packages/npm/package/idf-ui-react',
    'https://github.com/idenflu/idenflu-ui/releases/tag/idf-ui-react-v0.22.0',
    'https://github.com/idenflu/idenflu-ui/actions/runs/54321',
  ]);
});

test('React distinguishes an early failure, an uncertain result and incomplete records after publication', () => {
  const failed = { ...env, PUBLISH_RESULT: 'failure' };
  assert.match(message('react', failed).fallbackText, /실패/);
  for (const [stage, label] of [['requested', '게시 결과 미확인'], ['confirmed', '게시 완료 · 후속 기록 실패']]) {
    const card = message('react', { ...failed, RELEASE_SUMMARY: JSON.stringify({ ...release, stage }) });
    assert.ok(card.fallbackText.includes(label));
    assert.equal(card.cardsV2[0].card.header.title, '⚠️ Idenflu UI · React 패키지 게시');
    assert.match(card.cardsV2[0].card.sections[0].widgets[0].decoratedText.text, /#b06000/);
    assert.ok(!links(card).some(url => url.includes('/releases/')));
  }
});

test('missing webhook and skipped or cancelled runs make no requests', async () => {
  const unexpected = () => assert.fail('unexpected webhook request');
  await notify('react', { ...react, GOOGLE_CHAT_WEBHOOK_URL: '' }, unexpected);
  for (const result of ['skipped', 'cancelled']) {
    await notify('pages', { ...pages, DEPLOY_RESULT: result }, unexpected);
    await notify('react', { ...react, PUBLISH_RESULT: result }, unexpected);
  }
});

test('the webhook receives only the card and retries temporary outages with bounded delays', async () => {
  const waits = [];
  let calls = 0;
  const sent = await notify('react', react, async (url, options) => {
    assert.equal(url.href, env.GOOGLE_CHAT_WEBHOOK_URL);
    assert.equal(options.method, 'POST');
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal instanceof AbortSignal);
    assert.deepEqual(JSON.parse(options.body), message('react', react));
    assert.ok(!options.body.includes('not-a-secret'));
    calls++;
    if (calls === 1) throw new Error('offline');
    return new Response(null, { status: [0, 0, 429, 503, 200][calls] });
  }, async ms => waits.push(ms));
  assert.equal(sent, true);
  assert.deepEqual(waits, [1000, 2000, 4000]);
});

test('permanent errors stop immediately and failed delivery never prints the URL or the response', async () => {
  for (const [status, expected] of [[400, 1], [403, 1], [503, 4]]) {
    let calls = 0;
    await assert.rejects(notify('react', react, async () => {
      calls++;
      return new Response('private response', { status });
    }, async () => {}), { message: 'Google Chat 전송 실패' });
    assert.equal(calls, expected);
  }
  const result = spawnSync(process.execPath, ['scripts/notify-google-chat.mjs', 'react'], {
    env: { ...react, GOOGLE_CHAT_WEBHOOK_URL: 'invalid-not-a-secret' }, encoding: 'utf8',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /::warning::/);
  assert.doesNotMatch(result.stderr + result.stdout, /not-a-secret/);
});
