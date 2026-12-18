import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { packageRequire, siteRoot } from './runtime.mjs';

execFileSync(process.execPath, [
  packageRequire.resolve('typescript/bin/tsc'),
  '-p', resolve(siteRoot, 'tsconfig.json'), '--noEmit',
], { stdio: 'inherit' });
