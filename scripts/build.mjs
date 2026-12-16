import { execFileSync } from 'node:child_process';
import path from 'node:path';
const dir = path.resolve(import.meta.dirname);
execFileSync(process.execPath, [path.join(dir, 'generate.mjs')], { stdio: 'inherit' });
execFileSync(process.execPath, [path.join(dir, 'validate.mjs'), 'all'], { stdio: 'inherit' });
