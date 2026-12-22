// Runs the Maven wrapper in backend/ on Windows, macOS and Linux: node scripts/backend.js <maven args>
const { spawnSync } = require('child_process');
const path = require('path');

const windows = process.platform === 'win32';
const result = spawnSync(windows ? '.\\mvnw.cmd' : 'sh mvnw', process.argv.slice(2), {
  cwd: path.join(__dirname, '..', 'backend'),
  stdio: 'inherit',
  shell: true,
});
process.exit(result.status ?? 1);
