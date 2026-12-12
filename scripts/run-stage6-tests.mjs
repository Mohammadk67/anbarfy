import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const stage3Dir = path.resolve(__dirname, '../redesign/stage3');
const testDir = path.join(stage3Dir, 'test');
const files = fs.readdirSync(testDir)
  .filter(f => f.endsWith('.test.js'))
  .sort()
  .map(f => path.join('test', f));

const res = spawnSync(process.execPath, ['--test', ...files], {
  cwd: stage3Dir,
  stdio: 'inherit'
});
process.exit(res.status ?? 1);