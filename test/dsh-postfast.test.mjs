// The DeepSeek Harness plugin in packages/dsh-postfast: configuration and text
// that connect DSH to the hosted server with the user's API key. Its skills and
// README are checked in client-skills.test.mjs. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { clientSkillFiles } from '../scripts/sync-client-skills.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const DIR = join(ROOT, 'packages/dsh-postfast');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const pkg = JSON.parse(read('packages/dsh-postfast/package.json'));
const root = JSON.parse(read('package.json'));
const patch = read('packages/dsh-postfast/cordis.patch.yml');

test('dsh-postfast is a DSH bundle with nothing to run', () => {
  assert.equal(pkg.name, 'dsh-postfast');
  assert.deepEqual(pkg.dsh, { bundle: { patch: './cordis.patch.yml' } });
  // An upper bound would switch the plugin off at the next DSH release.
  assert.deepEqual(pkg.engines, { dsh: '>=0.3.0-rc.5' });
  for (const field of ['main', 'bin', 'scripts', 'dependencies', 'peerDependencies', 'optionalDependencies']) {
    assert.equal(pkg[field], undefined, field);
  }
  // npm's search and the plugin lists find it by this keyword.
  assert.ok(pkg.keywords.includes('dsh-plugin'));
  for (const network of ['Instagram', 'TikTok', 'Facebook', 'YouTube', 'LinkedIn', 'X', 'Threads', 'Pinterest', 'Bluesky', 'Telegram', 'Google Business Profile']) {
    assert.match(pkg.description, new RegExp(`\\b${network}\\b`));
  }
  assert.equal(pkg.repository.url, root.repository.url);
  assert.equal(pkg.repository.directory, 'packages/dsh-postfast');
  assert.equal(pkg.license, root.license);
  assert.equal(read('packages/dsh-postfast/LICENSE'), read('LICENSE'));
});

test('the config holds the hosted server and only a reference to the key', () => {
  assert.deepEqual(patch.match(/^ +url: .+$/gm), ['        url: https://mcp.postfa.st/mcp']);
  assert.deepEqual(patch.match(/^ +Authorization: .+$/gm), ["          Authorization: 'Bearer ${credential:POSTFAST_API_KEY}'"]);
  // DSH prints evaluated expressions and config values, so the key must come from neither.
  assert.doesNotMatch(patch, /process\.env/);
  assert.equal(patch.match(/!!js/g).length, 1);
});

test("the config's one expression finds the skills of the installed package", () => {
  const profile = realpathSync(mkdtempSync(join(tmpdir(), 'dsh-postfast-')));
  try {
    const installed = join(profile, 'node_modules', 'dsh-postfast');
    cpSync(DIR, installed, { recursive: true });
    const [, expression] = /bundledSkillDir: !!js (.+)$/m.exec(patch);
    const folder = new Function('baseUrl', `return ${expression}`)(pathToFileURL(`${profile}/`).href);
    assert.equal(folder, join(installed, 'skills'));
  } finally {
    rmSync(profile, { recursive: true, force: true });
  }
});

test('the dsh-postfast tarball holds the config, its text, the logo and the skills', () => {
  const out = JSON.parse(
    execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: DIR, encoding: 'utf8' }),
  );
  // npm 12 keys the result by package name; earlier versions return an array.
  const [packed] = Array.isArray(out) ? out : Object.values(out);
  assert.deepEqual(packed.files.map((file) => file.path).sort(), [
    'LICENSE', 'README.md', 'cordis.patch.yml', 'icon.png', 'locale/en.json', 'package.json',
    ...[...clientSkillFiles('packages/dsh-postfast/skills').keys()].map((file) => `skills/${file}`),
  ].sort());
  assert.ok(readFileSync(join(DIR, 'icon.png')).equals(readFileSync(join(ROOT, 'assets/logo.png'))));
  const { meta } = JSON.parse(read('packages/dsh-postfast/locale/en.json'));
  assert.equal(meta.title, 'PostFast');
  // Shown on the plugin's page, where a user without a key looks first.
  assert.match(meta.description, /API key.*postfa\.st/);
});

test('every npm README lists the same PostFast packages', () => {
  const line = /^PostFast's packages on npm are .+$/m;
  const [first, ...rest] = ['README.md', 'packages/postfast/README.md', 'packages/dsh-postfast/README.md'].map((path) => line.exec(read(path))?.[0]);
  assert.ok(first.includes(`\`${pkg.name}\``));
  for (const other of rest) assert.equal(other, first);
});
