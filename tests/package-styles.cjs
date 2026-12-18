const { componentStyleFiles } = require('../systems/idenflu-mono/studio/scripts/styles.mjs');

const urls = componentStyleFiles.map(name => `/packages/react/dist/${name}`);
const packageStyleLinks = urls.map(url => `<link rel="stylesheet" href="${url}">`).join('\n');

async function addPackageStyles(page) {
  for (const url of urls) await page.addStyleTag({ url });
}

module.exports = { addPackageStyles, packageStyleLinks };
