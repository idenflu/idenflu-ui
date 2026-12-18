import { appendFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { githubServices } from './release-services.mjs';

const qualityWorkflow = 'Design system quality';

// Pages deploys only the current main commit and only after its quality run succeeded.
// A run for an older commit is skipped because the newer commit's quality run deploys it.
export async function pagesSource({ services, trigger, sha }) {
  const main = await services.mainSha();
  const short = main.slice(0, 7);
  if (trigger === qualityWorkflow) {
    return sha === main ? { deploy: true, sha }
      : { deploy: false, reason: `main이 ${short}로 바뀌어 해당 커밋의 품질 검사가 끝난 뒤 배포합니다.` };
  }
  const run = await services.qualityRun(main);
  if (run?.conclusion === 'success') return { deploy: true, sha: main };
  if (run?.status !== 'completed') {
    return { deploy: false, reason: `main ${short}의 품질 검사가 끝나지 않았습니다. 성공하면 Pages가 다시 실행됩니다.` };
  }
  throw new Error(`main ${short}의 품질 검사 결과가 ${run.conclusion}이므로 배포하지 않습니다.`);
}

async function main() {
  const { GITHUB_REPOSITORY: repo, GITHUB_TOKEN: token, GITHUB_OUTPUT: output, TRIGGER_WORKFLOW: trigger, TRIGGER_SHA: sha } = process.env;
  const result = await pagesSource({ services: githubServices(repo, token), trigger, sha });
  if (!result.deploy) console.log(`::notice::${result.reason}`);
  appendFileSync(output, `deploy=${result.deploy}\nsha=${result.sha ?? ''}\n`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
