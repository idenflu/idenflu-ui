const { defineConfig } = require('@playwright/test');
const path = require('node:path');

// Used by scripts/affected-tests.mjs after the smoke checks, one suite per run.
const site = process.env.AFFECTED_SUITE === 'site';
const base = site ? require('./site/playwright.config.cjs') : require('./playwright.config.js');
const port = '4184';
const baseURL = 'http://127.0.0.1:' + port;
// The smoke checks already ran their own files' tagged tests in the same project.
// A pattern sees "project file title tags", so it names the files before the tag.
const smokeConfig = require('./playwright.smoke.config.cjs');
const smokeFiles = smokeConfig.testMatch
  .map(glob => glob.replace('**/', '').replaceAll('.', '\\.').replaceAll('*', '[^ /]*')).join('|');
const smoke = process.env.AFFECTED_SMOKE_RAN ? Object.fromEntries(smokeConfig.projects.map(project =>
  [project.name, new RegExp(`(?<![\\w-])(?:${smokeFiles}) .*(?:${project.grep.source})`)])) : {};

module.exports = defineConfig({
  ...base,
  testDir: path.resolve(__dirname, site ? 'site' : 'tests'),
  use: { ...base.use, baseURL },
  forbidOnly: true,
  globalTimeout: Number(process.env.AFFECTED_TIMEOUT) || 0,
  workers: 2,
  outputDir: path.resolve(__dirname, 'test-results', site ? 'affected-site' : 'affected-tests'),
  projects: site ? base.projects : base.projects.map(project => ({
    ...project,
    grepInvert: [project.grepInvert, smoke[project.name]].filter(Boolean),
  })),
  // Both the unversioned documentation and the deployment build are available.
  webServer: { command: 'node scripts/serve.mjs', cwd: __dirname, url: baseURL, env: { PORT: port }, reuseExistingServer: false, timeout: 180000 },
});
