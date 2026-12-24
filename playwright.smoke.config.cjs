const { defineConfig } = require('@playwright/test');
const base = require('./playwright.config.js');

// Serve the production build and public package fixtures without starting Vite.
const port = '4183';
const baseURL = 'http://127.0.0.1:' + port;
module.exports = defineConfig({
  ...base,
  testMatch: ['**/browser.spec.js', '**/package-style-contracts.spec.js', '**/style-policy-*.spec.js'],
  forbidOnly: true,
  workers: 2,
  use: { ...base.use, baseURL },
  projects: base.projects
    .filter(project => ['desktop-light', 'mobile'].includes(project.name))
    .map(project => ({
      ...project,
      grep: project.name === 'mobile' ? /@smokeMobile\b/ : /@smoke\b/,
    })),
  webServer: { command: 'node scripts/serve.mjs', url: baseURL, env: { PORT: port } },
});
