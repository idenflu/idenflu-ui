const { defineConfig } = require('@playwright/test');
const base = require('./playwright.config');

// Small browser-engine contract suite; the full docs site suite remains Chromium.
module.exports = defineConfig({
  ...base,
  outputDir: './test-results/compat',
  testDir: '.',
  testMatch: [
    'site/overlays.spec.cjs', 'site/select-binding-reset.spec.cjs', 'site/datetime-picker.spec.cjs', 'site/dialog-motion.spec.cjs',
    'tests/style-policy-*.spec.js', 'tests/control-inheritance.spec.js', 'tests/brand-theme.spec.js',
    'tests/dialog-in-form.spec.js', 'tests/dialog-pressed-focus.spec.js', 'tests/work-boards.spec.js',
  ],
  // The recorded no-app baseline is Chromium-specific. The interaction cases run on each engine.
  grep: /style-policy-(?!baseline)|control-inheritance|brand-theme|native dialog, select|anchored layers|Select binding resets|datetime selection stays pending|datetime range rejects|dialog motion plays|a form in a (mounted|portal) Dialog|in (a|the) dialog .*submit|a press opens|work boards:/,
  projects: ['chromium', 'firefox', 'webkit'].map(browserName => ({
    name: browserName,
    use: { browserName, viewport: { width: 1440, height: 1000 }, colorScheme: 'light', launchOptions: {} },
  })),
});
