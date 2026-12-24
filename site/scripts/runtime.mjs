import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const siteRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const repositoryRoot = resolve(siteRoot, '..');
export const packageRoot = resolve(repositoryRoot, 'packages/react');
export const packageModules = resolve(packageRoot, 'node_modules');

// Documentation tools reuse the repository's installed development dependencies.
// The library build and tests never load this documentation-owned module.
export const packageRequire = createRequire(resolve(packageRoot, 'package.json'));
export const requirePackage = packageRequire;
export const publicAliases = {
  '@idenflu/idf-ui-react/theme': resolve(packageRoot, 'dist/theme.js'),
  '@idenflu/idf-ui-react': resolve(packageRoot, 'dist/index.js'),
  '@idenflu/idf-ui-react/icons': resolve(packageRoot, 'dist/icons/index.js'),
  '@idenflu/idf-ui-react/icons/dynamic': resolve(packageRoot, 'dist/icons/dynamic.js'),
  '@idenflu/idf-ui-react/icons/names': resolve(packageRoot, 'dist/icons/names.js'),
  '@idenflu/idf-ui-react/package.json': resolve(packageRoot, 'package.json'),
  '@idenflu/idf-ui-react/tokens.json': resolve(packageRoot, 'dist/tokens.json'),
};
export const browserAliases = {
  ...publicAliases,
  react: dirname(packageRequire.resolve('react/package.json')),
  'react-dom': dirname(packageRequire.resolve('react-dom/package.json')),
};
export const publicTypePaths = {
  '@idenflu/idf-ui-react/theme': [resolve(packageRoot, 'dist/theme.d.ts')],
  '@idenflu/idf-ui-react': [resolve(packageRoot, 'dist/index.d.ts')],
  '@idenflu/idf-ui-react/icons': [resolve(packageRoot, 'dist/icons/index.d.ts')],
  '@idenflu/idf-ui-react/icons/dynamic': [resolve(packageRoot, 'dist/icons/dynamic.d.ts')],
  '@idenflu/idf-ui-react/icons/names': [resolve(packageRoot, 'dist/icons/names.d.ts')],
  '@idenflu/idf-ui-react/package.json': [resolve(packageRoot, 'package.json')],
  '@idenflu/idf-ui-react/tokens.json': [resolve(packageRoot, 'dist/tokens.json')],
  react:[resolve(packageModules, '@types/react')],
  'react/*': [resolve(packageModules, '@types/react/*')],
  'react-dom': [resolve(packageModules, '@types/react-dom')],
  'react-dom/*': [resolve(packageModules, '@types/react-dom/*')],
};
